/* ==========================================================================
   Atelier · éditeur « table » : grille de valeurs (logique)
   --------------------------------------------------------------------------
   Contenu d'une table de base de données, table de vérité, matrice, plan
   d'adressage, emploi du temps… Syntaxe, une ligne par rangée :
     | id | nom    | id_parrain |
     |----|--------|------------|
     | 1  | Julie  |            |
   Les barres de début et de fin sont facultatives, la ligne de tirets aussi.
   La première ligne donne les en-têtes. Une case vide s'écrit vide.
   Options :
     verrou     "entetes" (défaut) : en-têtes fixes ; "depart" : toutes les
                cases remplies au départ sont fixes ; "aucun"
     lignes     true : on peut ajouter et supprimer des lignes (défaut true)
     colonnes   true : on peut ajouter et supprimer des colonnes (défaut false)
     ordre      true : l'ordre des lignes compte dans la comparaison
     casse      true : la casse compte ; tolerance : écart permis sur les nombres
     cles       colonnes qui forment une clé (unicité contrôlée)
     types      { colonne: "entier" | "nombre" | "date" | "booleen" }
     mono       true : affichage en police à chasse fixe (tables de vérité)
   ========================================================================== */
(function (A: Atelier) {
  'use strict';

  const N = A.noyau,
    S = A.syntaxe,
    msg = N.message,
    ecart = N.ecart,
    tr = A.tr;

  function cellules(ligne: string) {
    let t = ligne.trim();
    if (t[0] === '|') t = t.slice(1);
    if (t[t.length - 1] === '|' && t[t.length - 2] !== '\\') t = t.slice(0, -1);
    return t.split(/(?<!\\)\|/).map(function (c) {
      return c.trim().replace(/\\\|/g, '|');
    });
  }

  function lire(texte: unknown) {
    const erreurs: ErreurLecture[] = [];
    let colonnes: string[] | null = null;
    const lignes: string[][] = [];
    String(texte == null ? '' : texte)
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .forEach(function (brut, i) {
        if (!brut.trim() || /^\s*--/.test(brut)) return;
        if (/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(brut)) return; // ligne de tirets
        const c = cellules(brut);
        if (!colonnes) {
          colonnes = c;
          return;
        }
        if (c.length > colonnes.length)
          erreurs.push(
            S.erreur(
              i + 1,
              tr(
                'Cette ligne a ' + c.length + ' cases pour ' + colonnes.length + ' colonnes.',
                'This row has ' + c.length + ' cells for ' + colonnes.length + ' columns.',
              ),
            ),
          );
        while (c.length < colonnes.length) c.push('');
        lignes.push(c.slice(0, colonnes.length));
      });
    return { modele: { colonnes: colonnes || [], lignes: lignes }, erreurs: erreurs };
  }

  function ecrire(m: ModeleTable | null | undefined) {
    if (!m || !m.colonnes.length) return '';
    const toutes = [m.colonnes].concat(m.lignes);
    const larg = m.colonnes.map(function (_, j) {
      return Math.max(
        3,
        Math.max.apply(
          null,
          toutes.map(function (l) {
            return String(l[j] == null ? '' : l[j]).length;
          }),
        ),
      );
    });
    function rangee(l: string[]) {
      return (
        '| ' +
        larg
          .map(function (w, j) {
            const v = String(l[j] == null ? '' : l[j]).replace(/\|/g, '\\|');
            return v + ' '.repeat(w - v.length);
          })
          .join(' | ') +
        ' |'
      );
    }
    return [
      rangee(m.colonnes),
      '|' +
        larg
          .map(function (w) {
            return '-'.repeat(w + 2);
          })
          .join('|') +
        '|',
    ]
      .concat(m.lignes.map(rangee))
      .join('\n');
  }

  /* Contrôles ------------------------------------------------------------------ */

  function indiceColonne(m: ModeleTable, nom: string) {
    return m.colonnes.findIndex(function (c) {
      return c.toLowerCase() === String(nom).toLowerCase();
    });
  }

  const TYPES: Record<string, { re: RegExp; libelle: string; en: string }> = {
    entier: { re: /^-?\d+$/, libelle: 'un entier', en: 'an integer' },
    nombre: { re: /^-?\d+([.,]\d+)?$/, libelle: 'un nombre', en: 'a number' },
    date: { re: /^\d{4}-\d{2}-\d{2}$/, libelle: 'une date AAAA-MM-JJ', en: 'a YYYY-MM-DD date' },
    booleen: {
      re: /^(0|1|v|f|vrai|faux|true|false)$/i,
      libelle: 'un booléen (0/1, vrai/faux)',
      en: 'a boolean (0/1, true/false)',
    },
  };

  function controler(m: ModeleTable | null | undefined, options?: OptionsTable) {
    options = options || {};
    const res: MessageControle[] = [];
    if (!m || !m.colonnes.length)
      return [msg('info', tr("La table est vide pour l'instant.", 'The table is empty for now.'))];
    let vides = 0;
    m.lignes.forEach(function (l) {
      l.forEach(function (v) {
        if (!String(v).trim()) vides++;
      });
    });
    if (vides && options.complet)
      res.push(
        msg('info', tr(N.pluriel(vides, 'case vide', 'cases vides') + '.', N.pluriel(vides, 'empty cell') + '.')),
      );
    if (options.cles && options.cles.length) {
      const idx = options.cles.map(function (c) {
        return indiceColonne(m, c);
      });
      if (
        idx.every(function (i) {
          return i >= 0;
        })
      ) {
        const vus: Record<string, number> = {};
        m.lignes.forEach(function (l, i) {
          const valeurs = idx.map(function (j) {
            return String(l[j]).trim();
          });
          const c = 'ligne ' + (i + 1);
          if (
            valeurs.some(function (v) {
              return !v;
            })
          )
            res.push(
              msg(
                'erreur',
                tr(
                  'Ligne ' + (i + 1) + ' : la clé (' + options.cles!.join(', ') + ') ne peut pas être vide.',
                  'Row ' + (i + 1) + ': the key (' + options.cles!.join(', ') + ') cannot be empty.',
                ),
                c,
              ),
            );
          const k = valeurs.join(String.fromCharCode(1));
          if (vus[k])
            res.push(
              msg(
                'erreur',
                tr(
                  'Lignes ' + vus[k] + ' et ' + (i + 1) + ' : même valeur de clé (' + valeurs.join(', ') + ').',
                  'Rows ' + vus[k] + ' and ' + (i + 1) + ': same key value (' + valeurs.join(', ') + ').',
                ),
                c,
              ),
            );
          else vus[k] = i + 1;
        });
      }
    }
    Object.keys(options.types || {}).forEach(function (col) {
      const j = indiceColonne(m, col),
        t = TYPES[options.types![col]];
      if (j < 0 || !t) return;
      m.lignes.forEach(function (l, i) {
        const v = String(l[j]).trim();
        if (v && !t.re.test(v))
          res.push(
            msg(
              'erreur',
              tr(
                'Ligne ' + (i + 1) + ', « ' + col + ' » : « ' + v + " » n'est pas " + t.libelle + '.',
                'Row ' + (i + 1) + ', “' + col + '”: “' + v + '” is not ' + t.en + '.',
              ),
              'ligne ' + (i + 1),
            ),
          );
      });
    });
    return res;
  }

  /* Comparaison ------------------------------------------------------------------ */

  function normale(v: unknown, options: OptionsTable): { nombre?: number; texte?: string } {
    let t = String(v == null ? '' : v)
      .trim()
      .replace(/\s+/g, ' ');
    if (/^(null|∅)$/i.test(t)) t = '';
    const n = t.replace(',', '.');
    // Un mot binaire (« 0110 », « 00101 ») n'est pas un nombre : ses zéros de tête comptent
    if (/^-?\d+(\.\d+)?$/.test(n) && !/^-?0\d/.test(n)) return { nombre: Number(n) };
    t = t.replace(/\s*,\s*/g, ', '); // une liste s'écrit avec ou sans espace après la virgule
    if (!options.casse) t = t.toLowerCase();
    if (!options.accents) t = N.sansAccents(t);
    return { texte: t };
  }
  function egales(a: unknown, b: unknown, options: OptionsTable) {
    const x = normale(a, options),
      y = normale(b, options);
    if (x.nombre != null && y.nombre != null) return Math.abs(x.nombre - y.nombre) <= (options.tolerance || 0) + 1e-9;
    return x.texte != null && y.texte != null && x.texte === y.texte;
  }

  function comparer(m: ModeleTable, sol: ModeleTable | null | undefined, options?: OptionsTable) {
    if (!sol) return null;
    options = options || {};
    const ecarts: Ecart[] = [];
    // Correspondance des colonnes : par nom, sinon par position
    const corresp = sol.colonnes.map(function (c, j) {
      const i = m.colonnes.findIndex(function (x) {
        return N.cle(x) === N.cle(c);
      });
      return i >= 0
        ? i
        : j < m.colonnes.length &&
            !sol.colonnes.some(function (y) {
              return N.cle(y) === N.cle(m.colonnes[j]);
            })
          ? j
          : -1;
    });
    corresp.forEach(function (i, j) {
      if (i < 0)
        ecarts.push(
          ecart(
            'manque',
            tr('Il manque la colonne « ' + sol.colonnes[j] + ' ».', 'The column “' + sol.colonnes[j] + '” is missing.'),
          ),
        );
      else if (N.cle(m.colonnes[i]) !== N.cle(sol.colonnes[j]))
        ecarts.push(
          ecart(
            'different',
            tr(
              'La colonne « ' + m.colonnes[i] + " » devrait s'appeler « " + sol.colonnes[j] + ' ».',
              'The column “' + m.colonnes[i] + '” should be called “' + sol.colonnes[j] + '”.',
            ),
            'colonne ' + m.colonnes[i],
          ),
        );
    });
    function ligneEtu(l: string[]) {
      return corresp.map(function (i) {
        return i >= 0 ? l[i] : '';
      });
    }
    const etu = m.lignes.map(ligneEtu),
      total = sol.lignes.length * sol.colonnes.length;
    let justes = 0;
    const utilisees = new Set<number>(),
      paires: [number, number][] = [];
    if (options.ordre) {
      sol.lignes.forEach(function (_l, i) {
        paires.push([i, i < etu.length ? i : -1]);
        if (i < etu.length) utilisees.add(i);
      });
    } else {
      // Chaque ligne attendue est associée à la ligne restante qui lui ressemble le plus
      sol.lignes.forEach(function (l, i) {
        let meilleur = -1,
          score = -1;
        etu.forEach(function (x, k) {
          if (utilisees.has(k)) return;
          const s = l.filter(function (v, j) {
            return egales(x[j], v, options);
          }).length;
          if (s > score) {
            score = s;
            meilleur = k;
          }
        });
        if (meilleur >= 0 && score > 0) utilisees.add(meilleur);
        else meilleur = -1;
        paires.push([i, meilleur]);
      });
    }
    paires.forEach(function (p) {
      const l = sol.lignes[p[0]];
      if (p[1] < 0) {
        ecarts.push(
          ecart(
            'manque',
            tr('Il manque la ligne « ' + l.join(' | ') + ' ».', 'The row “' + l.join(' | ') + '” is missing.'),
          ),
        );
        return;
      }
      const x = etu[p[1]],
        fausses: number[] = [];
      l.forEach(function (v, j) {
        if (egales(x[j], v, options)) justes++;
        else fausses.push(j);
      });
      fausses.forEach(function (j) {
        ecarts.push(
          ecart(
            'different',
            tr(
              'Ligne ' +
                (p[1] + 1) +
                ', « ' +
                sol.colonnes[j] +
                ' » : « ' +
                (x[j] || '(vide)') +
                ' » au lieu de « ' +
                (l[j] || '(vide)') +
                ' ».',
              'Row ' +
                (p[1] + 1) +
                ', “' +
                sol.colonnes[j] +
                '”: “' +
                (x[j] || '(empty)') +
                '” instead of “' +
                (l[j] || '(empty)') +
                '”.',
            ),
            'case ' + (p[1] + 1) + ':' + (corresp[j] + 1),
          ),
        );
      });
    });
    const enTrop = etu.length - utilisees.size;
    etu.forEach(function (x, k) {
      if (
        !utilisees.has(k) &&
        x.some(function (v) {
          return String(v).trim();
        })
      )
        ecarts.push(
          ecart(
            'exces',
            tr(
              'La ligne ' + (k + 1) + ' (« ' + m.lignes[k].join(' | ') + " ») n'apparaît pas dans la solution.",
              'Row ' + (k + 1) + ' (“' + m.lignes[k].join(' | ') + '”) does not appear in the solution.',
            ),
            'ligne ' + (k + 1),
          ),
        );
    });
    const score = total ? justes / (total + enTrop * sol.colonnes.length) : etu.length ? 0 : 1;
    return {
      score: score,
      ecarts: ecarts,
      resume:
        score === 1 && !ecarts.length
          ? tr('Identique à la solution proposée.', 'Identical to the proposed solution.')
          : tr(
              Math.round(score * 100) + ' % des cases justes · ' + N.pluriel(ecarts.length, 'écart'),
              Math.round(score * 100) + '% of cells correct · ' + N.pluriel(ecarts.length, 'difference'),
            ),
    };
  }

  A.editeurs.table = {
    nom: 'table',
    // Options reconnues (champ « options » d'un atelier), vérifiées par outils/verifier.js
    options: {
      verrou: 'cases non modifiables : entetes (défaut), depart (les cases remplies au départ) ou aucun',
      lignes: "false : pas d'ajout ni de suppression de lignes",
      colonnes: 'true : ajout et suppression de colonnes permis',
      ordre: "true : l'ordre des lignes compte",
      casse: 'true : la casse compte',
      accents: 'true : les accents comptent',
      tolerance: 'écart permis sur les nombres',
      cles: 'colonnes qui identifient une ligne (non vides, sans doublon)',
      types: 'type attendu par colonne : { "col": "entier" | "nombre" | "date" | "booleen" }',
      mono: 'true : police à chasse fixe',
      complet: 'true : signaler les cases vides',
    },
    libelle: 'Table',
    description: 'Grille de valeurs : la première ligne donne les en-têtes, les cases sont séparées par des barres |.',
    get aide() {
      return (
        tr(
          '<p>Une rangée par ligne, cases séparées par <code>|</code> ; la première ligne donne les en-têtes :</p>',
          '<p>One row per line, cells separated by <code>|</code>; the first line gives the headers:</p>',
        ) +
        "<pre><code class='language-plaintext'>| id | nom   | id_parrain |\n| 1  | Julie |            |\n| 2  | Marc  | 1          |</code></pre>" +
        tr(
          "<p>Une case vide s'écrit vide. La ligne de tirets sous les en-têtes est facultative.</p>",
          '<p>An empty cell is left empty. The line of dashes under the headers is optional.</p>',
        )
      );
    },
    vide: function () {
      return { colonnes: [], lignes: [] };
    },
    lire: lire,
    ecrire: ecrire,
    controler: controler,
    comparer: comparer,
    egales: egales,
    cibles: function (m) {
      const t = ((m && m.colonnes) || []).map(function (c) {
        return 'colonne ' + c;
      });
      ((m && m.lignes) || []).forEach(function (_, i) {
        t.push('ligne ' + (i + 1));
      });
      return t;
    },
    estVide: function (m) {
      return (
        !m ||
        !m.lignes.some(function (l) {
          return l.some(function (v) {
            return String(v).trim();
          });
        })
      );
    },
  };
})(window.Atelier as Atelier);
