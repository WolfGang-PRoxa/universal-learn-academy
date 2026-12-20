/* ==========================================================================
   Atelier · éditeur « sql » (logique)
   --------------------------------------------------------------------------
   Le texte est du SQL, exécuté sur le serveur local (PostgreSQL, PGlite)
   dans une base neuve créée par un jeu de données (options.jeu : nom d'un
   jeu déclaré par la page ou le quiz). Deux modes :
     requete (défaut)   l'étudiant écrit une requête ; son résultat est
                        comparé à celui de la solution (sans tenir compte
                        de l'ordre des lignes, sauf options.ordre ; des noms
                        de colonnes, sauf options.colonnes) ;
     script             l'étudiant écrit un script (CREATE TABLE, INSERT…) ;
                        des tests l'éprouvent ensuite, chacun sur les mêmes
                        données : { nom, requete, doit: "reussir"|"echouer" }
                        ou { nom, requete, resultat: true } (même résultat
                        qu'avec le script de la solution).
   La logique prépare les demandes d'exécution et interprète les réponses ;
   l'appel au serveur est fait par la vue (ou le vérificateur).
   ========================================================================== */
(function (A: Atelier) {
  'use strict';

  const N = A.noyau,
    msg = N.message,
    ecart = N.ecart,
    tr = A.tr;

  function valeurNormale(v: unknown) {
    if (v === null || v === undefined) return '∅';
    const s = String(v).trim();
    if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(s)) return String(Math.round(Number(s) * 1e6) / 1e6);
    return s;
  }

  // Compare deux résultats d'exécution : { ok, message }
  function comparerResultats(
    obtenu: ResultatSql | null | undefined,
    attendu: ResultatSql | null | undefined,
    options?: OptionsSql,
  ): { ok: boolean; message: string } {
    options = options || {};
    if (!obtenu) return { ok: false, message: tr('Pas de résultat.', 'No result.') };
    if (obtenu.erreur)
      return {
        ok: false,
        message: tr('La requête provoque une erreur : ' + obtenu.erreur, 'The query causes an error: ' + obtenu.erreur),
      };
    if (attendu && attendu.erreur)
      return {
        ok: false,
        message: tr(
          'La solution provoque une erreur : ' + attendu.erreur,
          'The solution causes an error: ' + attendu.erreur,
        ),
      };
    if (!obtenu.colonnes)
      return { ok: false, message: tr('La requête ne renvoie pas de lignes.', 'The query returns no rows.') };
    if (!attendu || !attendu.colonnes)
      return { ok: false, message: tr('La solution ne renvoie pas de lignes.', 'The solution returns no rows.') };
    if (obtenu.colonnes.length !== attendu.colonnes.length) {
      return {
        ok: false,
        message: tr(
          'La requête renvoie ' +
            N.pluriel(obtenu.colonnes.length, 'colonne') +
            ', ' +
            attendu.colonnes.length +
            ' attendue(s).',
          'The query returns ' +
            N.pluriel(obtenu.colonnes.length, 'column') +
            ', ' +
            attendu.colonnes.length +
            ' expected.',
        ),
      };
    }
    if (options.colonnes) {
      const noms = function (r: ResultatSql) {
        return r
          .colonnes!.map(function (c) {
            return c.toLowerCase();
          })
          .join(',');
      };
      if (noms(obtenu) !== noms(attendu))
        return {
          ok: false,
          message: tr(
            "Les colonnes n'ont pas les noms attendus (" + attendu.colonnes.join(', ') + ').',
            'The columns do not have the expected names (' + attendu.colonnes.join(', ') + ').',
          ),
        };
    }
    if (obtenu.total !== attendu.total) {
      return {
        ok: false,
        message: tr(
          'La requête renvoie ' + N.pluriel(obtenu.total as number, 'ligne') + ', ' + attendu.total + ' attendue(s).',
          'The query returns ' + N.pluriel(obtenu.total as number, 'row') + ', ' + attendu.total + ' expected.',
        ),
      };
    }
    const cle = function (l: (string | null)[]) {
      return JSON.stringify(l.map(valeurNormale));
    };
    const a = obtenu.lignes!.map(cle),
      b = attendu.lignes!.map(cle);
    if (!options.ordre) {
      a.sort();
      b.sort();
    }
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i])
        return {
          ok: false,
          message: tr(
            options.ordre
              ? 'Les lignes ne sont pas les bonnes, ou pas dans le bon ordre.'
              : 'Les lignes renvoyées ne sont pas celles attendues.',
            options.ordre
              ? 'The rows are not the right ones, or not in the right order.'
              : 'The returned rows are not the expected ones.',
          ),
        };
    }
    return {
      ok: true,
      message: tr(
        'Même résultat que la solution' + (options.ordre ? ', dans le bon ordre.' : '.'),
        'Same result as the solution' + (options.ordre ? ', in the right order.' : '.'),
      ),
    };
  }

  // Prépare l'évaluation : { demandes: [{ langage, jeu, requetes }], interpreter(reponses) }
  function evaluation(
    modele: ModeleCode | null | undefined,
    solution: ModeleCode | null | undefined,
    options?: OptionsSql,
    jeu?: string,
  ): EvaluationAtelier {
    options = options || {};
    const code = String((modele && modele.code) || '');
    const sol = solution ? String(solution.code || '') : '';
    jeu = jeu || '';
    if (options.mode === 'script') {
      const tests = (options.tests || []).filter(function (t) {
        return t && t.requete;
      });
      const requetes = tests.map(function (t) {
        return t.requete;
      });
      const demandes = [
        { langage: 'sql', jeu: jeu + '\n' + code, requetes: requetes.length ? requetes : ['SELECT 1'] },
      ];
      const besoinSolution = tests.some(function (t) {
        return t.resultat;
      });
      if (besoinSolution && sol) demandes.push({ langage: 'sql', jeu: jeu + '\n' + sol, requetes: requetes });
      return {
        demandes: demandes,
        interpreter: function (reponses) {
          const r = reponses[0] || {},
            ecarts: Ecart[] = [];
          if (r.erreur)
            return {
              score: 0,
              ecarts: [ecart('different', r.erreur)],
              resume: tr('Exécution impossible.', 'Cannot run.'),
            };
          const res = r.resultats || [];
          if (res[0] && /^Le jeu de données n'a pas pu être créé/.test(res[0].erreur || '')) {
            return {
              score: 0,
              ecarts: [
                ecart(
                  'different',
                  tr('Le script provoque une erreur : ', 'The script causes an error: ') +
                    res[0].erreur!.replace(/^Le jeu de données n'a pas pu être créé : /, ''),
                ),
              ],
              resume: tr("Le script ne s'exécute pas.", 'The script does not run.'),
              details: [],
            };
          }
          if (!tests.length)
            return {
              score: null,
              ecarts: [],
              resume: tr("Le script s'exécute sans erreur.", 'The script runs without errors.'),
              details: [],
            };
          let reussis = 0;
          const details: DetailTestSql[] = [];
          tests.forEach(function (t, i) {
            const x = res[i] || {};
            let ok, texte;
            if (t.resultat) {
              const c = comparerResultats(x, ((reponses[1] || {}).resultats || [])[i], options);
              ok = c.ok;
              texte = c.message;
            } else if (t.doit === 'echouer') {
              ok = Boolean(x.erreur);
              texte = ok
                ? tr('Refusé, comme attendu : ' + x.erreur, 'Rejected, as expected: ' + x.erreur)
                : tr('Cette instruction aurait dû être refusée.', 'This statement should have been rejected.');
            } else {
              ok = !x.erreur;
              texte = ok
                ? tr('Accepté, comme attendu.', 'Accepted, as expected.')
                : tr('Refusé à tort : ' + x.erreur, 'Wrongly rejected: ' + x.erreur);
            }
            if (ok) reussis++;
            else ecarts.push(ecart('different', (t.nom || 'Test ' + (i + 1)) + ' : ' + texte));
            details.push({ nom: t.nom || 'Test ' + (i + 1), requete: t.requete, ok: ok, message: texte });
          });
          const score = reussis / tests.length;
          return {
            score: score,
            ecarts: ecarts,
            details: details,
            resume: tr(
              reussis +
                ' test' +
                (reussis > 1 ? 's' : '') +
                ' réussi' +
                (reussis > 1 ? 's' : '') +
                ' sur ' +
                tests.length +
                '.',
              reussis + ' of ' + tests.length + ' test' + (tests.length > 1 ? 's' : '') + ' passed.',
            ),
          };
        },
      };
    }
    return {
      demandes: [{ langage: 'sql', jeu: jeu, requetes: sol ? [code, sol] : [code] }],
      interpreter: function (reponses) {
        const r = reponses[0] || {};
        if (r.erreur)
          return {
            score: 0,
            ecarts: [ecart('different', r.erreur)],
            resume: tr('Exécution impossible.', 'Cannot run.'),
          };
        const res = r.resultats || [];
        if (!sol)
          return {
            score: null,
            ecarts: [],
            resume:
              res[0] && res[0].erreur
                ? tr('La requête provoque une erreur.', 'The query causes an error.')
                : tr('Requête exécutée.', 'Query run.'),
            obtenu: res[0],
          };
        const c = comparerResultats(res[0], res[1], options);
        return {
          score: c.ok ? 1 : 0,
          ecarts: c.ok ? [] : [ecart('different', c.message)],
          resume: c.message,
          obtenu: res[0],
          attendu: res[1],
        };
      },
    };
  }

  A.editeurs.sql = {
    nom: 'sql',
    // Options reconnues (champ « options » d'un atelier), vérifiées par outils/verifier.js
    options: {
      jeu: 'nom du jeu de données (bloc atelier-jeux de la page, ou jeux du quiz)',
      mode: 'requete (défaut) ou script (création, modification, tests)',
      ordre: "true : l'ordre des lignes du résultat compte",
      colonnes: 'true : les noms des colonnes comptent',
      lignes: "hauteur de l'éditeur, en lignes",
    },
    libelle: 'SQL',
    description: 'Code SQL (PostgreSQL), exécuté sur un jeu de données.',
    get aide() {
      return tr(
        "<p>Du SQL PostgreSQL. <kbd>Ctrl</kbd> + <kbd>Entrée</kbd> exécute le code sur le jeu de données de l'exercice (serveur local nécessaire). Chaque exécution repart des mêmes données.</p>",
        '<p>PostgreSQL SQL. <kbd>Ctrl</kbd> + <kbd>Enter</kbd> runs the code on the exercise’s dataset (local server needed). Each run starts again from the same data.</p>',
      );
    },
    sansDessin: true,
    asynchrone: true,
    vide: function () {
      return { code: '' };
    },
    lire: function (texte) {
      return { modele: { code: String(texte == null ? '' : texte) }, erreurs: [] };
    },
    ecrire: function (m) {
      return m && m.code ? m.code : '';
    },
    controler: function (m) {
      const code = String((m && m.code) || '').trim();
      if (!code) return [msg('info', tr("Le code est vide pour l'instant.", 'The code is empty for now.'))];
      const res = [];
      if (/'[^']*$/.test(code.replace(/'[^']*'/g, ''))) res.push(msg('erreur', "Une apostrophe n'est pas refermée."));
      const p = (code.match(/\(/g) || []).length - (code.match(/\)/g) || []).length;
      if (p)
        res.push(
          msg(
            'erreur',
            tr(
              p > 0
                ? 'Il manque ' + N.pluriel(p, 'parenthèse fermante', 'parenthèses fermantes') + '.'
                : 'Il y a ' + N.pluriel(-p, 'parenthèse fermante', 'parenthèses fermantes') + ' en trop.',
              p > 0
                ? 'Missing ' + N.pluriel(p, 'closing parenthesis', 'closing parentheses') + '.'
                : N.pluriel(-p, 'closing parenthesis', 'closing parentheses') + ' too many.',
            ),
          ),
        );
      if (/[‘’]/.test(code))
        res.push(
          msg(
            'attention',
            tr(
              "Le code contient des apostrophes typographiques (‘ ’) : les remplacer par l'apostrophe droite '.",
              "The code contains curly apostrophes (‘ ’): replace them with the straight apostrophe '.",
            ),
          ),
        );
      return res;
    },
    comparer: function () {
      return null;
    },
    evaluation: evaluation,
    comparerResultats: comparerResultats,
    estVide: function (m) {
      return !m || !String(m.code || '').trim();
    },
  };
})(window.Atelier as Atelier);
