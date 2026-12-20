/* ==========================================================================
   Quiz · types de questions (QuizApp.types)
   --------------------------------------------------------------------------
   Chaque type fournit :
     consigne              phrase d'aide sous l'énoncé (facultative)
     rendre(q, zone, etat, ancienne)
                           construit la zone de réponse ; etat garde, pour la
                           tentative, l'ordre tiré au sort (il est archivé, si
                           bien qu'une reprise retrouve le même affichage) ;
                           ancienne est la réponse déjà donnée.
                           Renvoie { lire, verrouiller, corriger, choisir?, focus? }.
     noter(q, v)           score entre 0 et 1, ou null (auto-évaluation) ;
                           peut renvoyer une promesse (type code).
     resume(q, v)          la réponse donnée, en HTML
     solution(q)           la bonne réponse, en HTML
     acceptees(q)          toutes les réponses acceptées (facultatif)
     details(q, etat)      description textuelle de la question pour Claude
                           (choix, éléments…), dans l'ordre affiché
     attendu               true : afficher la réponse attendue quand c'est faux
   Le type « code » est défini dans code.js.
   ========================================================================== */
(function (A) {
  'use strict';

  const O = A.outils,
    el = O.el,
    html = O.html,
    echapper = O.echapper;
  const Tx = A.t; // textes de l'interface (T est ici la table des types)
  /** Type dont noter() répond toujours (appelé directement par d'autres). */
  type Notable<Q extends Question, V> = TypeQuestion<Q, V> & { noter(q: Q, v: V | null): number | null };
  /** Réponse d'une question à trous : indice choisi ou texte, par trou. */
  type ReponseTrous = (number | string | null)[];
  /** Les types de ce fichier dont on se sert ici même. */
  interface TypesDeBase extends TypesQuestions {
    'reponse-courte': Notable<QuestionCourte, string>;
    numerique: Notable<QuestionNumerique, string>;
    trous: Notable<QuestionTrous, ReponseTrous> & {
      bonTrou(t: Trou, v: number | string | null | undefined, q: QuestionTrous): boolean;
    };
  }
  // Nombre décimal à l'écrit : virgule en français
  function decimal(x: unknown) {
    return A.langue() === 'fr' ? String(x).replace('.', ',') : String(x);
  }
  const LETTRES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let compteurNoms = 0;
  const T = {} as TypesDeBase;

  function verrouiller(zone: HTMLElement) {
    zone.classList.add('verrou');
    zone.querySelectorAll<HTMLInputElement>('input, select, textarea, button').forEach(function (x) {
      x.disabled = true;
    });
  }
  function majCoches(liste: HTMLElement) {
    liste.querySelectorAll('.choix').forEach(function (lab) {
      lab.classList.toggle('coche', (lab.querySelector('input') as HTMLInputElement).checked);
    });
  }
  function texteLettre(q: Question & { choix: string[] }, etat: EtatQuestion | undefined, k: number) {
    const pos = etat && etat.ordre ? etat.ordre.indexOf(k) : k;
    return LETTRES[pos] + '. ' + O.texteDe(q.choix[k]);
  }
  function listeChoix(q: Question & { choix: string[] }, etat?: EtatQuestion) {
    const ordre = etat && etat.ordre ? etat.ordre : O.indices(q.choix.length);
    return (
      Tx('types.choixProposes') +
      '\n' +
      ordre
        .map(function (k, pos) {
          return LETTRES[pos] + '. ' + O.texteDe(q.choix[k]);
        })
        .join('\n')
    );
  }

  function rendreChoix(
    q: { choix: string[]; melanger?: boolean },
    zone: HTMLElement,
    etat: EtatQuestion,
    ancienne: number | number[] | null | undefined,
    multiple: boolean,
    classeListe?: string,
  ) {
    if (!etat.ordre)
      etat.ordre = q.melanger === false ? O.indices(q.choix.length) : O.melanger(O.indices(q.choix.length));
    const liste = el('div', 'choix-liste' + (multiple ? ' multi' : '') + (classeListe ? ' ' + classeListe : ''));
    liste.setAttribute('role', multiple ? 'group' : 'radiogroup');
    const nom = 'q' + ++compteurNoms;
    const labels: Record<number, HTMLLabelElement> = {};
    etat.ordre.forEach(function (k, pos) {
      const lab = el('label', 'choix');
      const inp = el('input');
      inp.type = multiple ? 'checkbox' : 'radio';
      inp.name = nom;
      inp.value = String(k);
      if (multiple ? ((ancienne as number[] | null) || []).indexOf(k) >= 0 : ancienne === k) inp.checked = true;
      lab.appendChild(inp);
      lab.appendChild(el('span', 'choix-lettre', LETTRES[pos]));
      lab.appendChild(html('span', 'choix-texte', q.choix[k]));
      liste.appendChild(lab);
      labels[k] = lab;
    });
    liste.addEventListener('change', function () {
      majCoches(liste);
    });
    majCoches(liste);
    zone.appendChild(liste);
    return { liste: liste, labels: labels };
  }

  /* QCM à une réponse ----------------------------------------------------------- */

  T.qcm = {
    consigne: function () {
      return Tx('types.consigne.qcm');
    },
    rendre: function (q, zone, etat, ancienne) {
      const r = rendreChoix(q, zone, etat, ancienne, false);
      return {
        lire: function () {
          const c = r.liste.querySelector<HTMLInputElement>('input:checked');
          return c ? Number(c.value) : null;
        },
        verrouiller: function () {
          verrouiller(r.liste);
        },
        corriger: function (v) {
          r.labels[q.reponse].classList.add('juste');
          if (v != null && v !== q.reponse) r.labels[v].classList.add('faux');
        },
        choisir: function (pos) {
          const inp = r.liste.querySelectorAll('input')[pos];
          if (inp && !inp.disabled) {
            inp.checked = true;
            majCoches(r.liste);
            inp.dispatchEvent(new Event('change', { bubbles: true }));
          }
        },
      };
    },
    noter: function (q, v) {
      return v === q.reponse ? 1 : 0;
    },
    resume: function (q, v) {
      return v == null ? null : q.choix[v];
    },
    solution: function (q) {
      return q.choix[q.reponse];
    },
    details: listeChoix,
    resumeTexte: function (q, v, etat) {
      return v == null ? null : texteLettre(q, etat, v);
    },
  } satisfies TypeQuestion<QuestionQcm, number>;

  /* QCM à plusieurs réponses ------------------------------------------------------ */

  T['qcm-multi'] = {
    consigne: function () {
      return Tx('types.consigne.qcmMulti');
    },
    rendre: function (q, zone, etat, ancienne) {
      const r = rendreChoix(q, zone, etat, ancienne, true);
      return {
        lire: function () {
          const v = Array.prototype.map.call(r.liste.querySelectorAll('input:checked'), function (i: HTMLInputElement) {
            return Number(i.value);
          }) as number[];
          return v.length
            ? v.sort(function (a, b) {
                return a - b;
              })
            : null;
        },
        verrouiller: function () {
          verrouiller(r.liste);
        },
        corriger: function (v) {
          v = v || [];
          q.choix.forEach(function (_, k) {
            const bon = q.reponses.indexOf(k) >= 0,
              coche = v.indexOf(k) >= 0;
            if (bon && coche) r.labels[k].classList.add('juste');
            else if (bon) r.labels[k].classList.add('manquee');
            else if (coche) r.labels[k].classList.add('faux');
          });
        },
        choisir: function (pos) {
          const inp = r.liste.querySelectorAll('input')[pos];
          if (inp && !inp.disabled) {
            inp.checked = !inp.checked;
            majCoches(r.liste);
            inp.dispatchEvent(new Event('change', { bubbles: true }));
          }
        },
      };
    },
    noter: function (q, v) {
      if (!v) return 0;
      const bons = v.filter(function (k) {
        return q.reponses.indexOf(k) >= 0;
      }).length;
      return Math.max(0, (bons - (v.length - bons)) / q.reponses.length);
    },
    resume: function (q, v) {
      return v == null
        ? null
        : '<ul>' +
            v
              .map(function (k) {
                return '<li>' + q.choix[k] + '</li>';
              })
              .join('') +
            '</ul>';
    },
    solution: function (q) {
      return (
        '<ul>' +
        q.reponses
          .map(function (k) {
            return '<li>' + q.choix[k] + '</li>';
          })
          .join('') +
        '</ul>'
      );
    },
    details: listeChoix,
    resumeTexte: function (q, v, etat) {
      return v == null
        ? null
        : v
            .map(function (k) {
              return texteLettre(q, etat, k);
            })
            .join('\n');
    },
  } satisfies TypeQuestion<QuestionQcmMulti, number[]>;

  /* Vrai ou faux ------------------------------------------------------------------- */

  T['vrai-faux'] = {
    rendre: function (q, zone, etat, ancienne) {
      const pseudo = { choix: [Tx('types.vrai'), Tx('types.faux')], melanger: false };
      const r = rendreChoix(pseudo, zone, etat, ancienne == null ? null : ancienne ? 0 : 1, false, 'vf');
      const bon = q.reponse ? 0 : 1;
      return {
        lire: function () {
          const c = r.liste.querySelector<HTMLInputElement>('input:checked');
          return c ? c.value === '0' : null;
        },
        verrouiller: function () {
          verrouiller(r.liste);
        },
        corriger: function (v) {
          r.labels[bon].classList.add('juste');
          if (v != null && (v ? 0 : 1) !== bon) r.labels[v ? 0 : 1].classList.add('faux');
        },
        choisir: function (pos) {
          const inp = r.liste.querySelectorAll('input')[pos];
          if (inp && !inp.disabled) {
            inp.checked = true;
            majCoches(r.liste);
            inp.dispatchEvent(new Event('change', { bubbles: true }));
          }
        },
      };
    },
    noter: function (q, v) {
      return v === q.reponse ? 1 : 0;
    },
    resume: function (_q, v) {
      return v == null ? null : v ? Tx('types.vrai') : Tx('types.faux');
    },
    solution: function (q) {
      return q.reponse ? Tx('types.vrai') : Tx('types.faux');
    },
    details: function () {
      return Tx('types.details.vraiFaux');
    },
  } satisfies TypeQuestion<QuestionVraiFaux, boolean>;

  /* Réponse courte ----------------------------------------------------------------- */

  function champTexte(
    zone: HTMLElement,
    ancienne: string | null | undefined,
    options?: { decimal?: boolean; unite?: string },
  ) {
    const ligne = el('div', 'champ-ligne');
    const champ = el('input', 'champ');
    champ.type = 'text';
    champ.autocomplete = 'off';
    champ.spellcheck = false;
    if (options && options.decimal) champ.inputMode = 'decimal';
    champ.setAttribute('aria-label', Tx('types.reponse'));
    if (ancienne != null) champ.value = ancienne;
    ligne.appendChild(champ);
    if (options && options.unite) ligne.appendChild(el('span', 'champ-unite', options.unite));
    zone.appendChild(ligne);
    return champ;
  }

  T['reponse-courte'] = {
    consigne: function () {
      return Tx('types.consigne.courte');
    },
    rendre: function (q, zone, _etat, ancienne) {
      const champ = champTexte(zone, ancienne);
      return {
        lire: function () {
          const v = champ.value.trim();
          return v ? v : null;
        },
        verrouiller: function () {
          champ.disabled = true;
        },
        corriger: function (v) {
          champ.classList.add(T['reponse-courte'].noter(q, v) ? 'juste' : 'faux');
        },
        focus: champ,
      };
    },
    noter: function (q, v) {
      if (v == null) return 0;
      const n = O.normaliser(v, q.casse, q.accents);
      return q.reponses.some(function (r) {
        return O.normaliser(r, q.casse, q.accents) === n;
      })
        ? 1
        : 0;
    },
    resume: function (_q, v) {
      return v == null ? null : echapper(v);
    },
    solution: function (q) {
      return q.reponses[0];
    },
    acceptees: function (q) {
      return q.reponses.map(String);
    },
    details: function (q) {
      return (
        Tx('types.details.courte') +
        (q.casse ? Tx('types.details.casse') : '') +
        (q.accents ? Tx('types.details.accents') : '') +
        '.'
      );
    },
    attendu: true,
  } satisfies Notable<QuestionCourte, string>;

  /* Réponse numérique -------------------------------------------------------------- */

  T.numerique = {
    consigne: function () {
      return Tx('types.consigne.numerique');
    },
    rendre: function (q, zone, _etat, ancienne) {
      const champ = champTexte(zone, ancienne, { decimal: true, unite: q.unite });
      return {
        lire: function () {
          const v = champ.value.trim();
          return v ? v : null;
        },
        verrouiller: function () {
          champ.disabled = true;
        },
        corriger: function (v) {
          champ.classList.add(T.numerique.noter(q, v) ? 'juste' : 'faux');
        },
        focus: champ,
      };
    },
    noter: function (q, v) {
      if (v == null) return 0;
      const x = Number(String(v).replace(/\s/g, '').replace(',', '.'));
      if (isNaN(x)) return 0;
      return Math.abs(x - q.reponse) <= (q.tolerance || 0) + 1e-9 ? 1 : 0;
    },
    resume: function (q, v) {
      return v == null ? null : echapper(v) + (q.unite ? ' ' + echapper(q.unite) : '');
    },
    solution: function (q) {
      const s = decimal(q.reponse) + (q.unite ? ' ' + q.unite : '');
      return q.tolerance ? s + ' <small>' + Tx('types.tolerance', { tolerance: decimal(q.tolerance) }) + '</small>' : s;
    },
    details: function (q) {
      return (
        Tx('types.details.numerique') +
        (q.unite ? Tx('types.details.unite', { unite: q.unite }) : '') +
        (q.tolerance ? Tx('types.details.tolerance', { tolerance: q.tolerance }) : '') +
        '.'
      );
    },
    attendu: true,
  } satisfies Notable<QuestionNumerique, string>;

  /* Texte ou code à trous ------------------------------------------------------------- */

  T.trous = {
    consigne: function () {
      return Tx('types.consigne.trous');
    },
    rendre: function (q, zone, etat, ancienne) {
      const conteneur = html(
        'div',
        q.code ? 'trous-code' : 'trous-texte',
        q.texte.replace(/\{\{(\d+)\}\}/g, '<span data-trou="$1"></span>'),
      );
      const champs: (HTMLSelectElement | HTMLInputElement)[] = [];
      if (!etat.ordres) etat.ordres = {};
      conteneur.querySelectorAll('[data-trou]').forEach(function (marque) {
        const k = Number(marque.getAttribute('data-trou'));
        const t = q.trous[k];
        let champ: HTMLSelectElement | HTMLInputElement;
        if (t.choix) {
          const ordres = etat.ordres!;
          if (!ordres[k])
            ordres[k] = t.melanger === false ? O.indices(t.choix.length) : O.melanger(O.indices(t.choix.length));
          champ = el('select', 'trou');
          champ.appendChild(el('option', null, '…')).value = '';
          ordres[k].forEach(function (i) {
            const o = el('option', null, (t.choix as string[])[i]);
            o.value = String(i);
            (champ as HTMLSelectElement).appendChild(o);
          });
          if (ancienne && ancienne[k] != null) champ.value = String(ancienne[k]);
        } else {
          champ = el('input', 'champ trou');
          champ.type = 'text';
          champ.autocomplete = 'off';
          champ.spellcheck = false;
          (champ as HTMLInputElement).size = Math.max(
            6,
            Math.max.apply(
              null,
              t.reponses.map(function (r) {
                return r.length;
              }),
            ) + 2,
          );
          if (ancienne && ancienne[k] != null) champ.value = String(ancienne[k]);
        }
        champ.setAttribute('aria-label', Tx('types.trou', { n: k + 1 }));
        marque.replaceWith(champ);
        champs[k] = champ;
      });
      zone.appendChild(conteneur);
      return {
        lire: function () {
          const v = champs.map(function (c) {
            if (c.tagName === 'SELECT') return c.value === '' ? null : Number(c.value);
            const t = c.value.trim();
            return t ? t : null;
          });
          return v.some(function (x) {
            return x != null;
          })
            ? v
            : null;
        },
        verrouiller: function () {
          champs.forEach(function (c) {
            c.disabled = true;
          });
        },
        corriger: function (v) {
          champs.forEach(function (c, k) {
            const ok = T.trous.bonTrou(q.trous[k], v ? v[k] : null, q);
            c.classList.add(ok ? 'juste' : 'faux');
            if (!ok) {
              const t = q.trous[k];
              c.insertAdjacentElement(
                'afterend',
                el('span', 'trou-solution', t.choix ? t.choix[t.reponse as number] : t.reponses[0]),
              );
            }
          });
        },
        focus: champs[0],
      };
    },
    bonTrou: function (t, v, q) {
      if (v == null) return false;
      if (t.choix) return v === t.reponse;
      const casse = t.casse != null ? t.casse : q.casse,
        accents = t.accents != null ? t.accents : q.accents;
      const n = O.normaliser(v, casse, accents);
      return t.reponses.some(function (r) {
        return O.normaliser(r, casse, accents) === n;
      });
    },
    noter: function (q, v) {
      if (!v) return 0;
      const bons = q.trous.filter(function (t, k) {
        return T.trous.bonTrou(t, v[k], q);
      }).length;
      return bons / q.trous.length;
    },
    resume: function (q, v) {
      if (v == null) return null;
      return v
        .map(function (x, k) {
          const t = q.trous[k];
          return k + 1 + '. ' + (x == null ? '—' : t.choix ? t.choix[x as number] : echapper(x));
        })
        .join(' · ');
    },
    solution: function (q) {
      return q.trous
        .map(function (t, k) {
          return k + 1 + '. ' + (t.choix ? t.choix[t.reponse as number] : t.reponses[0]);
        })
        .join(' · ');
    },
    acceptees: function (q) {
      return q.trous.map(function (t, k) {
        return k + 1 + '. ' + (t.choix ? O.texteDe(t.choix[t.reponse as number]) : t.reponses.join(' / '));
      });
    },
    details: function (q) {
      const texte = O.texteDe(
        q.texte.replace(/\{\{(\d+)\}\}/g, function (_, k) {
          return '[' + Tx('types.trouMin', { n: Number(k) + 1 }) + ']';
        }),
      );
      const choix = q.trous.map(function (t, k) {
        return t.choix
          ? Tx('types.details.trouListe', { n: k + 1, choix: t.choix.map(O.texteDe).join(', ') })
          : Tx('types.details.trouLibre', { n: k + 1 });
      });
      return Tx(q.code ? 'types.details.trousCode' : 'types.details.trous') + '\n' + texte + '\n' + choix.join('\n');
    },
  } satisfies TypesDeBase['trous'];

  /* Association ----------------------------------------------------------------------- */

  T.association = {
    consigne: function () {
      return Tx('types.consigne.association');
    },
    rendre: function (q, zone, etat, ancienne) {
      const droites = q.paires
        .map(function (p) {
          return p[1];
        })
        .concat(q.intrus || []);
      if (!etat.ordre) etat.ordre = O.melanger(O.indices(droites.length));
      if (!etat.lignes)
        etat.lignes = q.melanger === false ? O.indices(q.paires.length) : O.melanger(O.indices(q.paires.length));
      const grille = el('div', 'assoc');
      const selects: HTMLSelectElement[] = [],
        lignes: HTMLDivElement[] = [];
      etat.lignes.forEach(function (i) {
        const ligne = el('div', 'assoc-ligne');
        ligne.appendChild(html('div', 'assoc-gauche', q.paires[i][0]));
        const s = el('select');
        s.appendChild(el('option', null, Tx('types.choisir'))).value = '';
        etat.ordre!.forEach(function (j) {
          const o = el('option');
          o.value = String(j);
          o.textContent = O.texteDe(droites[j]);
          s.appendChild(o);
        });
        if (ancienne && ancienne[i] != null && ancienne[i] >= 0) s.value = String(ancienne[i]);
        s.setAttribute('aria-label', Tx('types.associeA', { texte: O.texteDe(q.paires[i][0]) }));
        ligne.appendChild(s);
        grille.appendChild(ligne);
        selects[i] = s;
        lignes[i] = ligne;
      });
      zone.appendChild(grille);
      return {
        lire: function () {
          const v = selects.map(function (s) {
            return s.value === '' ? -1 : Number(s.value);
          });
          return v.some(function (x) {
            return x >= 0;
          })
            ? v
            : null;
        },
        verrouiller: function () {
          selects.forEach(function (s) {
            s.disabled = true;
          });
        },
        corriger: function (v) {
          lignes.forEach(function (ligne, i) {
            const ok = v && v[i] === i;
            ligne.classList.add(ok ? 'juste' : 'faux');
            if (!ok) ligne.appendChild(html('div', 'assoc-solution', '→ ' + q.paires[i][1]));
          });
        },
      };
    },
    noter: function (q, v) {
      if (!v) return 0;
      return (
        v.filter(function (x, i) {
          return x === i;
        }).length / q.paires.length
      );
    },
    resume: function (q, v) {
      if (v == null) return null;
      const droites = q.paires
        .map(function (p) {
          return p[1];
        })
        .concat(q.intrus || []);
      return (
        '<ul>' +
        q.paires
          .map(function (p, i) {
            return '<li>' + p[0] + ' → ' + (v[i] >= 0 ? droites[v[i]] : '—') + '</li>';
          })
          .join('') +
        '</ul>'
      );
    },
    solution: function (q) {
      return (
        '<ul>' +
        q.paires
          .map(function (p) {
            return '<li>' + p[0] + ' → ' + p[1] + '</li>';
          })
          .join('') +
        '</ul>'
      );
    },
    details: function (q) {
      const droites = q.paires
        .map(function (p) {
          return p[1];
        })
        .concat(q.intrus || []);
      return (
        Tx('types.details.associer') +
        '\n' +
        q.paires
          .map(function (p) {
            return '- ' + O.texteDe(p[0]);
          })
          .join('\n') +
        '\n' +
        Tx('types.details.propositions') +
        '\n' +
        droites
          .map(function (d) {
            return '- ' + O.texteDe(d);
          })
          .join('\n')
      );
    },
  } satisfies TypeQuestion<QuestionAssociation, number[]>;

  /* Remise en ordre ------------------------------------------------------------------- */

  T.ordre = {
    consigne: function () {
      return Tx('types.consigne.ordre');
    },
    rendre: function (q, zone, etat, ancienne) {
      if (!etat.ordre) {
        let o = O.melanger(O.indices(q.elements.length)),
          essais = 0;
        while (
          o.every(function (x, i) {
            return x === i;
          }) &&
          essais++ < 10
        )
          o = O.melanger(o);
        etat.ordre = o;
      }
      const depart = (ancienne || etat.ordre) as number[];
      const liste = el('ol', 'ordre-liste');
      let glisse: HTMLLIElement | null = null;
      function signaler() {
        liste.dispatchEvent(new Event('change', { bubbles: true }));
      }
      function majBoutons() {
        const items = liste.children;
        for (let i = 0; i < items.length; i++) {
          const b = items[i].querySelectorAll<HTMLButtonElement>('.ordre-boutons button');
          b[0].disabled = i === 0 || liste.classList.contains('verrou');
          b[1].disabled = i === items.length - 1 || liste.classList.contains('verrou');
        }
      }
      depart.forEach(function (k) {
        const li = el('li', 'ordre-item');
        li.dataset.k = String(k);
        li.draggable = true;
        li.appendChild(el('span', 'ordre-poignee', '⋮⋮')).setAttribute('aria-hidden', 'true');
        li.appendChild(html('span', 'ordre-texte', q.elements[k]));
        const bs = el('span', 'ordre-boutons');
        const haut = el('button', null, '↑'),
          bas = el('button', null, '↓');
        haut.type = bas.type = 'button';
        haut.setAttribute('aria-label', Tx('types.monter'));
        bas.setAttribute('aria-label', Tx('types.descendre'));
        haut.addEventListener('click', function () {
          if (li.previousElementSibling) liste.insertBefore(li, li.previousElementSibling);
          majBoutons();
          haut.focus();
          signaler();
        });
        bas.addEventListener('click', function () {
          if (li.nextElementSibling) liste.insertBefore(li.nextElementSibling, li);
          majBoutons();
          bas.focus();
          signaler();
        });
        bs.appendChild(haut);
        bs.appendChild(bas);
        li.appendChild(bs);
        li.addEventListener('dragstart', function (e) {
          if (liste.classList.contains('verrou')) {
            e.preventDefault();
            return;
          }
          glisse = li;
          li.classList.add('glisse');
          e.dataTransfer!.effectAllowed = 'move';
          try {
            e.dataTransfer!.setData('text/plain', '');
          } catch (x) {
            /* Firefox */
          }
        });
        li.addEventListener('dragend', function () {
          li.classList.remove('glisse');
          glisse = null;
          majBoutons();
          signaler();
        });
        li.addEventListener('dragover', function (e) {
          if (!glisse || glisse === li) return;
          e.preventDefault();
          const r = li.getBoundingClientRect();
          liste.insertBefore(glisse, e.clientY < r.top + r.height / 2 ? li : li.nextSibling);
        });
        liste.appendChild(li);
      });
      zone.appendChild(liste);
      majBoutons();
      return {
        lire: function () {
          return Array.prototype.map.call(liste.children, function (li: HTMLLIElement) {
            return Number(li.dataset.k);
          }) as number[];
        },
        verrouiller: function () {
          liste.classList.add('verrou');
          Array.prototype.forEach.call(liste.children, function (li: HTMLLIElement) {
            li.draggable = false;
          });
          majBoutons();
        },
        corriger: function () {
          Array.prototype.forEach.call(liste.children, function (li: HTMLLIElement, i: number) {
            li.classList.add(Number(li.dataset.k) === i ? 'juste' : 'faux');
          });
        },
      };
    },
    noter: function (q, v) {
      if (!v) return 0;
      return (
        v.filter(function (k, i) {
          return k === i;
        }).length / q.elements.length
      );
    },
    resume: function (q, v) {
      return v == null
        ? null
        : '<ol>' +
            v
              .map(function (k) {
                return '<li>' + q.elements[k] + '</li>';
              })
              .join('') +
            '</ol>';
    },
    solution: function (q) {
      return (
        '<ol>' +
        q.elements
          .map(function (e) {
            return '<li>' + e + '</li>';
          })
          .join('') +
        '</ol>'
      );
    },
    details: function (q, etat) {
      const ordre = etat && etat.ordre ? etat.ordre : O.indices(q.elements.length);
      return (
        Tx('types.details.ordre') +
        '\n' +
        ordre
          .map(function (k) {
            return '- ' + O.texteDe(q.elements[k]);
          })
          .join('\n')
      );
    },
  } satisfies TypeQuestion<QuestionOrdre, number[]>;

  /* Question ouverte -------------------------------------------------------------------- */

  T.ouverte = {
    consigne: function () {
      return Tx('types.consigne.ouverte');
    },
    rendre: function (_q, zone, _etat, ancienne) {
      const zoneTexte = el('textarea', 'champ zone');
      zoneTexte.setAttribute('aria-label', Tx('types.reponse'));
      zoneTexte.placeholder = Tx('types.reponse') + '…';
      if (ancienne != null) zoneTexte.value = ancienne;
      zone.appendChild(zoneTexte);
      return {
        lire: function () {
          return zoneTexte.value.trim();
        },
        verrouiller: function () {
          zoneTexte.disabled = true;
        },
        corriger: function () {
          /* la réponse modèle s'affiche dans le retour */
        },
        focus: zoneTexte,
      };
    },
    noter: function () {
      return null;
    },
    resume: function (_q, v) {
      return v ? echapper(v).replace(/\n/g, '<br>') : null;
    },
    solution: function (q) {
      return q.reponse_modele;
    },
    details: function (q) {
      return (
        Tx('types.details.ouverte') +
        (q.criteres && q.criteres.length
          ? '\n' +
            Tx('types.details.criteres') +
            '\n' +
            q.criteres
              .map(function (c) {
                return '- ' + O.texteDe(c);
              })
              .join('\n')
          : '')
      );
    },
  } satisfies TypeQuestion<QuestionOuverte, string>;

  // Réponse donnée, en texte (archives, Claude)
  function resumeTexte(q: Question, v: unknown, etat: EtatQuestion | undefined) {
    const t = T[q.type];
    if (t.resumeTexte) return t.resumeTexte(q, v, etat);
    const r = t.resume(q, v);
    return r == null ? null : O.texteDe(r);
  }

  A.types = T;
  A.resumeTexte = resumeTexte;
  A.LETTRES = LETTRES;
})(window.QuizApp);
