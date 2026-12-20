/* ==========================================================================
   Quiz · démarrage (dernier module chargé)
   Détecte le serveur local, complète la barre du haut (état de la
   connexion, qui ouvre le menu de l'assistant IA, portail, réglages), puis
   lance le quiz ou le portail.
   ========================================================================== */
(function (A) {
  'use strict';

  const O = A.outils,
    el = O.el,
    C = A.connexion,
    T = A.t;

  // cle : texte du bouton dans textes.js, refait quand la langue change
  function boutonBarre(classe: string, icone: string, cle: string, action: () => void) {
    const b = el('button', 'bouton-barre ' + classe);
    b.type = 'button';
    b.innerHTML = O.icone(icone);
    function libeller() {
      b.setAttribute('aria-label', T(cle));
      b.title = T(cle);
    }
    libeller();
    document.addEventListener('ula:langue', libeller);
    b.addEventListener('click', action);
    return b;
  }

  // Témoin de connexion et boutons, avant le bouton de thème de la charte
  function completerBarre() {
    const barre = document.querySelector('.barre');
    if (!barre || barre.querySelector('.etat-serveur')) return;
    const groupe = el('div', 'barre-quiz');
    const etat = el('button', 'etat-serveur');
    etat.type = 'button';
    // Serveur joignable : menu de l'assistant IA (le choisir, ou le configurer)
    etat.addEventListener('click', function () {
      if (C.enLigne) A.dialogues.menuIa(etat);
      else A.dialogues.serveur();
    });
    groupe.appendChild(etat);
    if (C.enLigne && !document.querySelector('main.portail')) {
      groupe.appendChild(
        boutonBarre('', 'portail', 'barre.portail', function () {
          location.href = '/_outils/quiz/portail.html';
        }),
      );
    }
    // Dans l'application installée, la roue dentée de la charte (cours.js) ouvre ses
    // paramètres, qui contiennent ces réglages : pas de second bouton
    if (!/\bStudiesApp\//.test(navigator.userAgent)) {
      groupe.appendChild(
        boutonBarre('', 'reglages', 'barre.reglages', function () {
          A.dialogues.reglages();
        }),
      );
    }
    // Avant l'icône maison et le thème de la charte, qui restent côte à côte à droite
    const suivant = barre.querySelector('.bouton-accueil') || barre.querySelector('.bouton-theme');
    if (suivant) barre.insertBefore(groupe, suivant);
    else barre.appendChild(groupe);

    function maj() {
      let classe, texte, titre;
      const a = C.etat && C.etat.assistant;
      if (C.claudeDisponible()) {
        classe = 'ok';
        texte = C.assistant().nom;
        titre = T('barre.claudeTitre', { version: a ? a.version : C.etat!.claude.version });
      } else if (C.enLigne) {
        classe = 'partiel';
        texte = T('barre.sansClaude');
        titre = T('barre.sansClaudeTitre');
      } else {
        classe = 'hors-ligne';
        texte = T('barre.horsLigne');
        titre = T('barre.horsLigneTitre');
      }
      etat.className = 'etat-serveur ' + classe + (C.enLigne ? ' menu' : '');
      etat.textContent = texte;
      etat.title = C.enLigne ? titre + '\n' + T('ia.menuTitre') : titre;
      if (C.enLigne) etat.setAttribute('aria-haspopup', 'menu');
      else etat.removeAttribute('aria-haspopup');
    }
    maj();
    C.surChangement(maj);
    document.addEventListener('ula:langue', maj);
  }

  function lancerQuiz(racine: HTMLElement) {
    const source = document.getElementById('quiz-donnees');
    if (!source) return;
    let d: DonneesQuiz;
    try {
      d = JSON.parse(source.textContent as string);
    } catch (e) {
      erreur(racine, 'Données JSON illisibles : ' + (e as Error).message);
      return;
    }
    const problemes: string[] = [];
    if (!d.id) problemes.push('identifiant « id » manquant');
    if (!Array.isArray(d.questions) || !d.questions.length) problemes.push('aucune question');
    (d.questions || []).forEach(function (q, i) {
      if (!A.types[q.type]) problemes.push('question ' + (i + 1) + ' : type inconnu « ' + q.type + ' »');
      if (!q.id) problemes.push('question ' + (i + 1) + ' : « id » manquant');
    });
    if (problemes.length) {
      erreur(racine, problemes.join('\n'));
      return;
    }
    A.quiz = new A.Quiz(racine, d);
    A.quiz.accueil();
    // Langue changée dans l'application : l'écran en cours est refait dans la nouvelle
    // langue (la réponse en cours de saisie est gardée)
    document.addEventListener('ula:langue', function () {
      const q = A.quiz!;
      if (q.ecran === 'accueil') q.accueil();
      else if (q.ecran === 'question' && q.session) {
        const cle = q.questionCourante();
        if (cle && q.session.valide[cle.id]) return; // correction affichée : rien à perdre, mais pas d'état à refaire
        q.enregistrer();
        q.afficherQuestion(q.session.index);
      } else if (q.ecran === 'resultats') q.afficherResultats();
    });
  }

  function erreur(racine: HTMLElement, message: string) {
    const d = el('div', 'quiz-erreur');
    d.appendChild(el('strong', null, T('moteur.erreur')));
    d.appendChild(el('pre', null, message));
    racine.appendChild(d);
  }

  // L'atelier (_outils/atelier/) ajoute le type de question « atelier » : si la page le
  // charge, on attend qu'il soit prêt avant de lancer le quiz
  function atelierCharge() {
    if (!document.querySelector('script[src*="_outils/atelier/assets/atelier.js"]')) return Promise.resolve(null);
    return new Promise(function (r) {
      if (window.Atelier) r(window.Atelier.charge);
      else
        document.addEventListener(
          'atelier:defini',
          function () {
            r(window.Atelier!.charge);
          },
          { once: true },
        );
    }).then(function () {
      return window.Atelier!;
    });
  }

  function demarrer() {
    C.initialiser()
      .then(function () {
        completerBarre();
        return atelierCharge();
      })
      .then(function (atelier) {
        if (atelier && atelier.brancherQuiz) atelier.brancherQuiz(A);
        const quiz = document.querySelector<HTMLElement>('main.quiz');
        if (quiz) lancerQuiz(quiz);
        const portail = document.querySelector<HTMLElement>('main.portail');
        if (portail) A.portail = new A.Portail(portail);
      })
      .catch(function (e) {
        console.error('[quiz] démarrage :', e);
      })
      .finally(function () {
        if (A._pret) A._pret(A);
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
  else demarrer();
})(window.QuizApp);
