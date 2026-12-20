/* ==========================================================================
   Atelier · vue « sql » (interface)
   --------------------------------------------------------------------------
   Éditeur de code de l'outil de quiz (coloration, numéros de ligne,
   Ctrl+Entrée), bouton « Exécuter » et résultat sous l'éditeur. Le jeu de
   données de l'exercice est décrit au-dessus, script compris. L'exécution
   passe par le serveur local (PostgreSQL, PGlite).
   ========================================================================== */
(function (A: Atelier) {
  'use strict';

  const N = A.noyau,
    el = N.el,
    tr = A.tr;

  function Q(): Partial<QuizApp> {
    return window.QuizApp || {};
  }

  function zoneJeu(jeu: (JeuSql & { nom: string }) | null): HTMLElement | null {
    if (!jeu) return null;
    const d = el('details', 'jeu-donnees');
    d.appendChild(el('summary', null, tr('Données : ' + (jeu.titre || jeu.nom), 'Data: ' + (jeu.titre || jeu.nom))));
    if (jeu.description) {
      const x = el('div', 'jeu-description');
      x.innerHTML = jeu.description;
      d.appendChild(x);
    }
    const voir = el('details', 'jeu-script');
    voir.appendChild(el('summary', null, tr('Script SQL de création', 'SQL creation script')));
    const p = el('pre'),
      c = el('code', 'language-sql');
    c.textContent = jeu.script || '';
    p.appendChild(c);
    voir.appendChild(p);
    d.appendChild(voir);
    return d;
  }

  function creer(conteneur: HTMLElement, ctx: ContexteVue<ModeleCode, OptionsSql>): InstanceVue<ModeleCode> {
    let m: ModeleCode = null!;
    const o = ctx.options || {},
      jeu = ctx.jeu ? ctx.jeu() : null;
    const racine = el('div', 'atelier-sql');
    const zj = zoneJeu(jeu);
    if (zj) racine.appendChild(zj);
    let ed: Pick<EditeurCode, 'valeur' | 'definir' | 'focus' | 'saisie'>;
    const sortie = el('div', 'code-sortie');
    sortie.hidden = true;
    sortie.setAttribute('aria-live', 'polite');
    const q = Q();
    function surSaisie() {
      m.code = ed.valeur();
      ctx.modifie(m, false);
    }
    if (q.code && q.code.editeur) {
      ed = q.code.editeur(racine, {
        langage: 'sql',
        valeur: '',
        lignes: o.lignes || 6,
        lectureSeule: ctx.lectureSeule,
        surExecuter: executer,
      });
      ed.saisie.addEventListener('input', surSaisie);
      ed.saisie.addEventListener('change', function () {
        ctx.modifie(m, true);
      });
    } else {
      const z = el('textarea', 'atelier-redaction mono');
      z.rows = o.lignes || 6;
      racine.appendChild(z);
      ed = {
        valeur: function () {
          return z.value;
        },
        definir: function (v: string) {
          z.value = v;
        },
        focus: function () {
          z.focus();
        },
        saisie: z,
      };
      z.addEventListener('input', surSaisie);
    }
    const barre = el('div', 'code-barre');
    const b = N.bouton(
      tr('Exécuter', 'Run'),
      'petit',
      executer,
      tr('Exécuter le code (Ctrl+Entrée)', 'Run the code (Ctrl+Enter)'),
    );
    barre.appendChild(b);
    const aide = el('span', 'code-aide');
    barre.appendChild(aide);
    racine.appendChild(barre);
    racine.appendChild(sortie);
    conteneur.appendChild(racine);

    function majAide() {
      const C = Q().connexion;
      const ok = C && C.executable && C.executable('sql');
      aide.textContent = tr(
        ok
          ? 'Ctrl+Entrée · chaque exécution repart des mêmes données'
          : 'Pour exécuter le SQL, ouvrir la page depuis le serveur local (lancer.bat).',
        ok
          ? 'Ctrl+Enter · each run starts again from the same data'
          : 'To run the SQL, open the page from the local server (lancer.bat).',
      );
      b.disabled = !ok;
    }
    majAide();
    if (Q().connexion && (Q().connexion as Partial<ConnexionQuiz>).surChangement) Q().connexion!.surChangement(majAide);

    function executer() {
      const C = Q().connexion;
      if (!C || !C.executable || !C.executable('sql')) {
        majAide();
        return;
      }
      b.disabled = true;
      sortie.hidden = false;
      sortie.innerHTML = '';
      sortie.appendChild(el('p', 'sortie-message attente', tr('Exécution…', 'Running…')));
      C.executer({ langage: 'sql', code: ed.valeur(), jeu: jeu ? jeu.script : '' })
        .then(function (r) {
          Q().code!.afficherResultat(sortie, 'sql', r);
        })
        .catch(function (e) {
          sortie.innerHTML = '';
          sortie.appendChild(el('pre', 'brut sortie-erreur', e.message));
        })
        .finally(function () {
          b.disabled = false;
        });
    }

    return {
      afficher: function (modele) {
        m = modele;
        if (ed.valeur() !== (m.code || '')) ed.definir(m.code || '');
      },
      surligner: function () {},
      effacerSurlignage: function () {},
      focus: function () {
        ed.focus();
      },
      executer: executer,
    };
  }

  function statique(modele: ModeleCode): Element {
    const p = el('pre'),
      c = el('code', 'language-sql');
    c.textContent = modele.code || '';
    p.appendChild(c);
    return p;
  }

  A.vues.sql = { creer: creer, statique: statique };
})(window.Atelier as Atelier);
