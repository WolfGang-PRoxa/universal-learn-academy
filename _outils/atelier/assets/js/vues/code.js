/* ==========================================================================
   Atelier · vue « code » (interface)
   --------------------------------------------------------------------------
   Éditeur de code de l'outil de quiz (coloration, numéros de ligne,
   indentation). Quand le serveur local sait exécuter le langage (C, Python,
   JavaScript), un bouton « Exécuter » et la sortie sous l'éditeur ; sinon
   (Ruby), le code s'écrit et se relit seulement.
   ========================================================================== */
(function (A) {
  'use strict';

  var N = A.noyau,
    el = N.el,
    tr = A.tr;

  function Q() {
    return window.QuizApp || {};
  }
  function langageDe(o) {
    return (o && o.langage) || 'ruby';
  }
  // Langue highlight.js : le C POSIX se colore comme du C
  function hljsDe(langage) {
    return langage === 'c-posix' ? 'c' : langage;
  }

  function creer(conteneur, ctx) {
    var m = null,
      o = ctx.options || {},
      langage = langageDe(o);
    var racine = el('div', 'atelier-code-libre');
    var ed,
      q = Q();
    function surSaisie() {
      m.code = ed.valeur();
      ctx.modifie(m, false);
    }
    if (q.code && q.code.editeur) {
      ed = q.code.editeur(racine, {
        langage: langage,
        hljs: hljsDe(langage),
        valeur: '',
        lignes: o.lignes || 10,
        lectureSeule: ctx.lectureSeule,
        surExecuter: executer,
        libelle: 'Code ' + (A.editeurs.code.LANGAGES[langage] || langage),
      });
      ed.saisie.addEventListener('input', surSaisie);
      ed.saisie.addEventListener('change', function () {
        ctx.modifie(m, true);
      });
    } else {
      var z = el('textarea', 'atelier-redaction mono');
      z.rows = o.lignes || 10;
      z.readOnly = Boolean(ctx.lectureSeule);
      z.spellcheck = false;
      racine.appendChild(z);
      ed = {
        valeur: function () {
          return z.value;
        },
        definir: function (v) {
          z.value = v;
        },
        focus: function () {
          z.focus();
        },
        saisie: z,
      };
      z.addEventListener('input', surSaisie);
    }
    // Entrée standard (option « entree ») : ce que le programme lit au clavier, modifiable
    var zoneEntree = null;
    if (o.entree != null && ['c', 'c-posix', 'python', 'javascript'].indexOf(langage) >= 0) {
      var blocEntree = el('label', 'code-entree');
      blocEntree.appendChild(
        el('span', 'code-entree-titre', tr('Entrée standard (clavier)', 'Standard input (keyboard)')),
      );
      zoneEntree = el('textarea', 'atelier-redaction mono');
      zoneEntree.rows = Math.min(6, Math.max(2, String(o.entree).split('\n').length));
      zoneEntree.spellcheck = false;
      zoneEntree.value = String(o.entree);
      blocEntree.appendChild(zoneEntree);
      racine.appendChild(blocEntree);
    }
    var barre = el('div', 'code-barre'),
      b = null;
    var aide = el('span', 'code-aide');
    var sortie = el('div', 'code-sortie');
    sortie.hidden = true;
    sortie.setAttribute('aria-live', 'polite');
    if (['c', 'c-posix', 'python', 'javascript'].indexOf(langage) >= 0) {
      b = N.bouton(
        tr('Exécuter', 'Run'),
        'petit',
        executer,
        tr('Exécuter le code (Ctrl+Entrée)', 'Run the code (Ctrl+Enter)'),
      );
      barre.appendChild(b);
    }
    barre.appendChild(aide);
    racine.appendChild(barre);
    racine.appendChild(sortie);
    conteneur.appendChild(racine);

    function executable() {
      var C = Q().connexion;
      return Boolean(b && C && C.executable && C.executable(langage));
    }
    function majAide() {
      var nom = A.editeurs.code.LANGAGES[langage] || langage;
      if (!b)
        aide.textContent = tr(
          nom + " · Tab indente · le code s'écrit et se relit, sans exécution",
          nom + ' · Tab indents · the code is written and read over, not run',
        );
      else if (executable()) aide.textContent = tr('Ctrl+Entrée exécute le programme', 'Ctrl+Enter runs the program');
      else
        aide.textContent = tr(
          'Pour exécuter le code, ouvrir la page depuis le serveur local (lancer.bat).',
          'To run the code, open the page from the local server (lancer.bat).',
        );
      if (b) b.disabled = !executable();
    }
    majAide();
    if (Q().connexion && Q().connexion.surChangement) Q().connexion.surChangement(majAide);

    function executer() {
      if (!executable()) {
        majAide();
        return;
      }
      var C = Q().connexion;
      b.disabled = true;
      sortie.hidden = false;
      sortie.innerHTML = '';
      sortie.appendChild(el('p', 'sortie-message attente', tr('Exécution…', 'Running…')));
      C.executer({ langage: langage, code: ed.valeur(), entrees: zoneEntree ? [zoneEntree.value] : undefined })
        .then(function (r) {
          Q().code.afficherResultat(sortie, langage, r);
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
    };
  }

  function statique(modele, options) {
    var p = el('pre'),
      c = el('code', 'language-' + hljsDe(langageDe(options)));
    c.textContent = modele.code || '';
    p.appendChild(c);
    return p;
  }

  A.vues.code = { creer: creer, statique: statique };
})(window.Atelier);
