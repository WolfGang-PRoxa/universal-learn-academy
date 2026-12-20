/* ==========================================================================
   Quiz · boîtes de dialogue (QuizApp.dialogues)
   --------------------------------------------------------------------------
   ouvrir()      boîte générique (<dialog>)
   confirmer()   question à plusieurs réponses, renvoie une promesse
   reglages()    assistant IA (Claude, ChatGPT ou Gemini), modèle et effort de
                 Claude pour chaque usage, chemin de Claude Code, langages
                 disponibles, quota de l'abonnement
   generer()     génération d'un nouveau quiz par Claude Code, puis suivi
   serveur()     explications quand le serveur local n'est pas lancé
   menuIa(ancre) petit menu de l'assistant IA : le choisir, ou le configurer
   ========================================================================== */
(function (A) {
  'use strict';

  const O = A.outils,
    el = O.el,
    html = O.html,
    T = A.t;

  // Noms des types en français (ordre des cases) ; affichés via A.libelleType (textes.js)
  A.LIBELLES_TYPES = {
    qcm: 'QCM (une réponse)',
    'qcm-multi': 'QCM (plusieurs réponses)',
    'vrai-faux': 'Vrai ou faux',
    'reponse-courte': 'Réponse courte',
    numerique: 'Réponse numérique',
    trous: 'Texte ou code à trous',
    association: 'Association',
    ordre: 'Remise en ordre',
    ouverte: 'Question ouverte (rédaction)',
    code: 'Écriture de code (exécuté)',
    atelier: 'Atelier (diagramme, schéma, table…)',
  };

  /* Boîte générique ----------------------------------------------------------------- */

  function ouvrir(o: OptionsDialogue): Dialogue {
    const d = el('dialog', 'dialogue' + (o.classe ? ' ' + o.classe : ''));
    const tete = el('div', 'dialogue-tete');
    tete.appendChild(el('h2', null, o.titre));
    const x = O.bouton(
      '',
      'bouton-icone-seul',
      function () {
        fermer();
      },
      'fermer',
    );
    x.setAttribute('aria-label', T('commun.fermer'));
    tete.appendChild(x);
    d.appendChild(tete);
    const corps = el('div', 'dialogue-corps');
    if (o.contenu) corps.appendChild(o.contenu);
    d.appendChild(corps);
    const pied = el('div', 'dialogue-pied');
    d.appendChild(pied);
    function actions(liste?: ActionDialogue[]) {
      pied.innerHTML = '';
      (liste || []).forEach(function (a) {
        if (a.espace) {
          pied.appendChild(el('span', 'espace'));
          return;
        }
        pied.appendChild(
          O.bouton(
            a.libelle,
            a.classe,
            function () {
              a.action(fermer);
            },
            a.icone,
          ),
        );
      });
    }
    actions(o.actions);
    function fermer() {
      if (!d.open) return;
      d.close();
    }
    d.addEventListener('close', function () {
      if (o.surFermeture) o.surFermeture();
      d.remove();
    });
    d.addEventListener('click', function (e) {
      if (e.target === d) fermer();
    });
    document.body.appendChild(d);
    d.showModal();
    O.insecables(corps);
    return { dialogue: d, corps: corps, fermer: fermer, actions: actions };
  }

  function confirmer<V>(titre: string, texte: string, choix: ChoixConfirmation<V>[]): Promise<V | null> {
    return new Promise<V | null>(function (resolve) {
      let valeur: V | null = null;
      const contenu = html('div', 'dialogue-texte', texte);
      const b = ouvrir({
        titre: titre,
        contenu: contenu,
        classe: 'petit',
        actions: ([{ espace: true }] as ActionDialogue[]).concat(
          choix.map(function (c) {
            return {
              libelle: c.libelle,
              classe: c.classe,
              action: function (f: () => void) {
                valeur = c.valeur;
                f();
              },
            };
          }),
        ),
        surFermeture: function () {
          resolve(valeur);
        },
      });
      return b;
    });
  }

  /* Serveur hors ligne ------------------------------------------------------------------ */
  // serveur() et reglages() ne servent que sans l'application installée (lancer.bat,
  // navigateur) : en français, comme tout ce qui s'affiche sans elle.

  function serveur() {
    const C = A.connexion;
    const c = el('div');
    c.appendChild(
      html(
        'p',
        null,
        'Cette page est ouverte depuis le disque. Le quiz fonctionne, mais sans Claude en direct, sans exécution de code et avec des archives gardées dans ce navigateur seulement.',
      ),
    );
    c.appendChild(
      html(
        'p',
        null,
        "Pour tout activer, lancer le serveur local : double-cliquer sur <code>lancer.bat</code> dans le dossier <code>studies</code> (ou <code>lancer.sh</code> dans un terminal). Une fenêtre reste ouverte tant que le serveur tourne, et le portail s'ouvre dans le navigateur. L'application Studies (<code>lancer-app.bat</code>) fait la même chose dans sa propre fenêtre.",
      ),
    );
    if (C.serveurDetecte) {
      const p = el('p', 'dialogue-important');
      p.appendChild(document.createTextNode('Le serveur tourne déjà : '));
      const a = el('a', null, 'ouvrir cette page depuis le serveur');
      a.href = C.urlServeur();
      p.appendChild(a);
      p.appendChild(document.createTextNode('.'));
      c.appendChild(p);
    }
    ouvrir({
      titre: 'Serveur local',
      contenu: c,
      classe: 'petit',
      actions: [
        { espace: true },
        {
          libelle: 'Fermer',
          classe: 'principal',
          action: function (f) {
            f();
          },
        },
      ],
    });
  }

  /* Réglages ------------------------------------------------------------------------------ */

  function reglages() {
    // Application installée (studies/app) : ces réglages sont dans ses paramètres,
    // que la fenêtre ouvre quand une page va vers /_app/parametres (_outils/app/fenetres.js)
    if (/\bStudiesApp\//.test(navigator.userAgent)) {
      location.href = '/_app/parametres#assistant';
      return;
    }
    const C = A.connexion;
    if (!C.enLigne) {
      serveur();
      return;
    }
    C.rafraichir()
      .then(function (e) {
        const r = JSON.parse(JSON.stringify(e.reglages));
        const c = el('div', 'reglages');

        // Assistant : Claude (Claude Code), ChatGPT (Codex CLI) ou Gemini (Gemini CLI)
        const sa = el('section', 'reglages-section');
        sa.appendChild(el('h3', null, T('reglages.assistant')));
        const choixIa = el('select', 'champ');
        const NOMS_IA: Record<string, string> = {
          claude: 'Claude (Claude Code)',
          codex: 'ChatGPT (Codex CLI)',
          gemini: 'Gemini (Gemini CLI)',
        };
        (e.fournisseurs || ['claude']).forEach(function (f) {
          const o = el('option', null, NOMS_IA[f] || f);
          o.value = f;
          o.selected = (r.fournisseur || 'claude') === f;
          choixIa.appendChild(o);
        });
        sa.appendChild(choixIa);
        const ia = e.assistant;
        if (ia && ia.fournisseur !== 'claude')
          sa.appendChild(
            el(
              'p',
              'reglages-etat ' + (ia.disponible ? 'ok' : 'ko'),
              ia.disponible ? ia.outil + ' ' + ia.version + ' : ' + ia.executable : ia.erreur,
            ),
          );
        const champsIa: Record<string, { bloc: HTMLDivElement; modele: HTMLInputElement; chemin: HTMLInputElement }> =
          {};
        ['codex', 'gemini'].forEach(function (f) {
          if (!r[f]) return;
          const bloc = el('div', 'reglages-outil');
          const outil = f === 'codex' ? 'Codex CLI' : 'Gemini CLI';
          const lm = el('label', 'reglages-champ');
          lm.appendChild(el('span', null, T('reglages.modeleOutil')));
          const modele = el('input', 'champ');
          modele.type = 'text';
          modele.value = r[f].modele || '';
          lm.appendChild(modele);
          const lc = el('label', 'reglages-champ');
          lc.appendChild(el('span', null, T('reglages.cheminOutil', { outil: outil })));
          const ch = el('input', 'champ');
          ch.type = 'text';
          ch.value = r[f].executable || '';
          lc.appendChild(ch);
          bloc.appendChild(lm);
          bloc.appendChild(lc);
          sa.appendChild(bloc);
          champsIa[f] = { bloc: bloc, modele: modele, chemin: ch };
        });
        function montrerChampsIa() {
          Object.keys(champsIa).forEach(function (f) {
            champsIa[f].bloc.hidden = choixIa.value !== f;
          });
        }
        choixIa.addEventListener('change', montrerChampsIa);
        montrerChampsIa();
        sa.appendChild(el('p', 'reglages-note', T('reglages.assistantNote')));
        c.appendChild(sa);

        // Claude Code
        const sc = el('section', 'reglages-section');
        sc.appendChild(el('h3', null, 'Claude Code'));
        sc.appendChild(
          el(
            'p',
            'reglages-etat ' + (e.claude.disponible ? 'ok' : 'ko'),
            e.claude.disponible ? 'Trouvé : version ' + e.claude.version : e.claude.erreur,
          ),
        );
        if (e.claude.disponible) sc.appendChild(el('p', 'reglages-chemin', e.claude.executable));
        const lab = el('label', 'reglages-champ');
        lab.appendChild(el('span', null, "Chemin de l'exécutable (laisser vide pour la recherche automatique)"));
        const chemin = el('input', 'champ');
        chemin.type = 'text';
        chemin.value = r.claude.executable || '';
        chemin.placeholder = 'Recherche automatique : PATH, extension VS Code…';
        lab.appendChild(chemin);
        sc.appendChild(lab);
        const q = e.quota && e.quota.unifiedWindows;
        if (q) {
          sc.appendChild(
            el(
              'p',
              'reglages-quota',
              'Abonnement : ' +
                (q.five_hour ? Math.round(q.five_hour.utilization * 100) + ' % de la fenêtre de 5 h' : '') +
                (q.seven_day ? ' · ' + Math.round(q.seven_day.utilization * 100) + ' % de la semaine' : '') +
                (q.five_hour && q.five_hour.resetsAt
                  ? ' · renouvellement à ' +
                    new Date(q.five_hour.resetsAt * 1000).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : ''),
            ),
          );
        }
        c.appendChild(sc);

        // Modèles par usage
        const su = el('section', 'reglages-section');
        su.appendChild(el('h3', null, 'Modèle pour chaque usage'));
        su.appendChild(
          html(
            'p',
            'reglages-note',
            "Avec l'abonnement Pro, Sonnet, Opus et Haiku sont inclus ; Fable demande des crédits en plus. Opus donne les meilleures réponses mais consomme le quota plus vite ; l'effort règle le temps de réflexion.",
          ),
        );
        const grille = el('div', 'reglages-usages');
        Object.keys(e.usages).forEach(function (u) {
          const ligne = el('div', 'reglages-usage');
          const t = el('div', 'reglages-usage-titre');
          t.appendChild(el('strong', null, e.usages[u].libelle));
          t.appendChild(el('span', null, e.usages[u].description));
          ligne.appendChild(t);
          const choix = el('div', 'reglages-usage-choix');
          const sel = el('select');
          sel.setAttribute('aria-label', 'Modèle · ' + e.usages[u].libelle);
          let connu = false;
          e.modeles.forEach(function (m) {
            const o = el('option', null, m.libelle);
            o.value = m.id;
            if (m.id === r.usages[u].modele) {
              o.selected = true;
              connu = true;
            }
            sel.appendChild(o);
          });
          const autre = el('option', null, 'Autre…');
          autre.value = '__autre';
          sel.appendChild(autre);
          const libre = el('input', 'champ');
          libre.type = 'text';
          libre.placeholder = 'claude-sonnet-5…';
          libre.hidden = connu;
          if (!connu) {
            sel.value = '__autre';
            libre.value = r.usages[u].modele;
          }
          sel.addEventListener('change', function () {
            libre.hidden = sel.value !== '__autre';
            r.usages[u].modele = sel.value === '__autre' ? libre.value.trim() : sel.value;
          });
          libre.addEventListener('input', function () {
            r.usages[u].modele = libre.value.trim();
          });
          const eff = el('select');
          eff.setAttribute('aria-label', 'Effort · ' + e.usages[u].libelle);
          e.efforts.forEach(function (x) {
            const o = el('option', null, x ? 'effort ' + x : 'effort par défaut');
            o.value = x;
            if (x === r.usages[u].effort) o.selected = true;
            eff.appendChild(o);
          });
          eff.addEventListener('change', function () {
            r.usages[u].effort = eff.value;
          });
          const res = el('span', 'reglages-test');
          const tester = O.bouton('Tester', 'petit', function () {
            tester.disabled = true;
            res.className = 'reglages-test';
            res.textContent = 'Enregistrement et test…';
            C.modifierReglages(r)
              .then(function () {
                return C.tester(u);
              })
              .then(function (x) {
                res.className = 'reglages-test ok';
                res.textContent =
                  'OK · ' + (x.modele || '').replace(/^claude-/, '') + ' · ' + (x.duree / 1000).toFixed(1) + ' s';
              })
              .catch(function (err) {
                res.className = 'reglages-test ko';
                res.textContent = err.message.slice(0, 160);
              })
              .finally(function () {
                tester.disabled = false;
              });
          });
          choix.appendChild(sel);
          choix.appendChild(libre);
          choix.appendChild(eff);
          choix.appendChild(tester);
          ligne.appendChild(choix);
          ligne.appendChild(res);
          grille.appendChild(ligne);
        });
        su.appendChild(grille);
        c.appendChild(su);

        // Exécution du code
        const sx = el('section', 'reglages-section');
        sx.appendChild(el('h3', null, 'Exécution du code'));
        const ul = el('ul', 'reglages-langages');
        Object.keys(e.executeurs).forEach(function (k) {
          ul.appendChild(
            el(
              'li',
              e.executeurs[k] ? 'ok' : 'ko',
              (A.code.NOMS[k] || k) + ' : ' + (e.executeurs[k] || 'indisponible'),
            ),
          );
        });
        sx.appendChild(ul);
        c.appendChild(sx);

        ouvrir({
          titre: 'Réglages',
          contenu: c,
          classe: 'large',
          actions: [
            {
              libelle: 'Annuler',
              classe: 'discret',
              action: function (f) {
                f();
              },
            },
            { espace: true },
            {
              libelle: 'Enregistrer',
              classe: 'principal',
              action: function (f) {
                r.claude.executable = chemin.value.trim();
                r.fournisseur = choixIa.value;
                Object.keys(champsIa).forEach(function (f) {
                  r[f].modele = champsIa[f].modele.value.trim();
                  r[f].executable = champsIa[f].chemin.value.trim();
                });
                C.modifierReglages(r)
                  .then(function () {
                    return C.rafraichir(true);
                  })
                  .then(function () {
                    O.notifier('Réglages enregistrés.');
                    f();
                  })
                  .catch(function (err) {
                    O.notifier(err.message, 'erreur');
                  });
              },
            },
          ],
        });
      })
      .catch(function (err) {
        O.notifier('Serveur injoignable : ' + err.message, 'erreur');
      });
  }

  /* Menu de l'assistant IA ------------------------------------------------------------------
     Ouvert par les libellés de l'assistant (témoin de la barre du haut, puce du panneau
     de conversation, bouton de l'atelier) : choisir l'assistant des quiz, ou ouvrir les
     réglages de l'un d'eux. ancre : élément sous lequel le menu s'ouvre. */

  const SECTIONS_IA: Record<string, string> = { claude: 'claude', codex: 'chatgpt', gemini: 'gemini' };

  function configurerIa(f: string) {
    // Application installée : carte de connexion de l'assistant dans ses paramètres
    if (/\bStudiesApp\//.test(navigator.userAgent)) {
      location.href = '/_app/parametres#' + (SECTIONS_IA[f] || 'assistant');
      return;
    }
    reglages();
  }

  let menuOuvert: { ancre: HTMLElement; fermer: () => void } | null = null;
  function menuIa(ancre: HTMLElement) {
    const C = A.connexion;
    if (menuOuvert) {
      const deja = menuOuvert.ancre === ancre;
      menuOuvert.fermer();
      if (deja) return;
    }
    if (!C.enLigne) {
      serveur();
      return;
    }
    const actuel = C.assistant().fournisseur;
    const m = el('div', 'menu-ia');
    m.setAttribute('role', 'menu');
    m.setAttribute('aria-label', T('ia.menu'));
    m.appendChild(el('p', 'menu-ia-titre', T('ia.menu')));
    C.ASSISTANTS.forEach(function (f) {
      const info = C.infosAssistant(f);
      const ligne = el('div', 'menu-ia-ligne' + (f === actuel ? ' actuel' : ''));
      const choix = el('button', 'menu-ia-choix');
      choix.type = 'button';
      choix.setAttribute('role', 'menuitemradio');
      choix.setAttribute('aria-checked', String(f === actuel));
      choix.title = T('ia.choix', { nom: info.nom });
      choix.innerHTML =
        '<span class="menu-ia-coche" aria-hidden="true">' + (f === actuel ? O.icone('verifier') : '') + '</span>';
      const textes = el('span', 'menu-ia-textes');
      textes.appendChild(el('strong', null, info.nom));
      textes.appendChild(el('span', null, T('ia.aide.' + f)));
      choix.appendChild(textes);
      choix.addEventListener('click', function () {
        fermer();
        if (f === actuel) return;
        ancre.classList.add('occupe');
        C.choisirAssistant(f)
          .then(function (e) {
            const a = e && e.assistant;
            if (a && !a.disponible) O.notifier(T('ia.introuvable', { nom: info.nom, outil: info.outil }), 'erreur');
            else O.notifier(T('ia.choisi', { nom: info.nom }));
          })
          .catch(function (err) {
            O.notifier(err.message, 'erreur');
          })
          .then(function () {
            ancre.classList.remove('occupe');
          });
      });
      const regler = el('button', 'menu-ia-regler');
      regler.type = 'button';
      regler.setAttribute('role', 'menuitem');
      regler.innerHTML = O.icone('reglages');
      regler.title = T('ia.configurer', { nom: info.nom });
      regler.setAttribute('aria-label', regler.title);
      regler.addEventListener('click', function () {
        fermer();
        configurerIa(f);
      });
      ligne.appendChild(choix);
      ligne.appendChild(regler);
      m.appendChild(ligne);
    });
    document.body.appendChild(m);

    // Sous l'ancre, aligné sur son bord droit, sans sortir de l'écran
    const r = ancre.getBoundingClientRect();
    const largeur = m.offsetWidth,
      hauteur = m.offsetHeight;
    const gauche = Math.min(Math.max(8, r.right - largeur), window.innerWidth - largeur - 8);
    let haut = r.bottom + 6;
    if (haut + hauteur > window.innerHeight - 8) haut = Math.max(8, r.top - hauteur - 6);
    m.style.left = gauche + 'px';
    m.style.top = haut + 'px';
    ancre.setAttribute('aria-expanded', 'true');

    const boutons = Array.prototype.slice.call(m.querySelectorAll('button')) as HTMLButtonElement[];
    (m.querySelector<HTMLElement>('.actuel .menu-ia-choix') || boutons[0]).focus();
    function dehors(e: Event) {
      if (!m.contains(e.target as Node) && !ancre.contains(e.target as Node)) fermer();
    }
    function clavier(e: KeyboardEvent) {
      const i = boutons.indexOf(document.activeElement as HTMLButtonElement);
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        fermer();
        ancre.focus();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        boutons[(i + (e.key === 'ArrowDown' ? 1 : boutons.length - 1)) % boutons.length].focus();
      } else if (e.key === 'Tab') fermer();
    }
    function fermer() {
      m.remove();
      ancre.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', dehors, true);
      window.removeEventListener('resize', fermer);
      menuOuvert = null;
    }
    m.addEventListener('keydown', clavier);
    setTimeout(function () {
      document.addEventListener('pointerdown', dehors, true);
    }, 0);
    window.addEventListener('resize', fermer);
    menuOuvert = { ancre: ancre, fermer: fermer };
  }

  /* Génération d'un quiz ------------------------------------------------------------------ */

  const CLE_TACHE = 'quiz-generation';

  function generer(o: { donnees?: DonneesQuiz; derniere?: unknown; page?: string }) {
    const C = A.connexion;
    if (!C.enLigne) {
      serveur();
      return;
    }
    const d = o.donnees || { questions: [] };
    const typesQuiz: string[] = [];
    d.questions.forEach(function (q) {
      if (typesQuiz.indexOf(q.type) < 0) typesQuiz.push(q.type);
    });
    const c = el('div', 'generation');

    function radio(nom: string, valeur: string, texte: string, coche?: boolean) {
      const lab = el('label', 'ligne-choix');
      const i = el('input');
      i.type = 'radio';
      i.name = nom;
      i.value = valeur;
      i.checked = Boolean(coche);
      lab.appendChild(i);
      lab.appendChild(html('span', null, texte));
      return lab;
    }
    const fs1 = el('fieldset', 'quiz-reglage');
    fs1.appendChild(el('legend', null, T('generer.sujet')));
    fs1.appendChild(radio('gen-sujet', 'meme', T('generer.meme'), true));
    fs1.appendChild(
      radio(
        'gen-sujet',
        'erreurs',
        T('generer.erreurs') + (o.derniere ? '' : ' <small>' + T('generer.aucuneTentative') + '</small>'),
      ),
    );
    const lAutre = radio('gen-sujet', 'autre', T('generer.autre'));
    const autre = el('input', 'champ');
    autre.type = 'text';
    autre.placeholder = T('generer.autreExemple');
    lAutre.appendChild(autre);
    autre.addEventListener('focus', function () {
      (lAutre.querySelector('input') as HTMLInputElement).checked = true;
    });
    fs1.appendChild(lAutre);
    c.appendChild(fs1);

    const fs2 = el('fieldset', 'quiz-reglage');
    fs2.appendChild(el('legend', null, T('accueil.types')));
    const types = el('div', 'themes');
    Object.keys(A.LIBELLES_TYPES).forEach(function (t) {
      const lab = el('label', 'theme-puce');
      const i = el('input');
      i.type = 'checkbox';
      i.value = t;
      i.checked = typesQuiz.indexOf(t) >= 0;
      lab.appendChild(i);
      lab.appendChild(document.createTextNode(A.libelleType(t)));
      types.appendChild(lab);
    });
    fs2.appendChild(types);
    fs2.appendChild(el('p', 'reglages-note', T('generer.unType')));
    c.appendChild(fs2);

    const fs3 = el('fieldset', 'quiz-reglage');
    fs3.appendChild(el('legend', null, T('generer.format')));
    const ligne = el('div', 'reglages-ligne');
    const ln = el('label', null, T('generer.nombre'));
    const nombre = el('input', 'champ nombre');
    nombre.type = 'number';
    nombre.min = '3';
    nombre.max = '60';
    nombre.value = String(d.questions.length || 15);
    ln.appendChild(nombre);
    ligne.appendChild(ln);
    const ld = el('label', null, T('generer.difficulte'));
    const diff = el('select');
    [
      ['meme', T('generer.comparable')],
      ['plus_facile', T('generer.plusFacile')],
      ['plus_difficile', T('generer.plusDifficile')],
    ].forEach(function (x) {
      const op = el('option', null, x[1]);
      op.value = x[0];
      diff.appendChild(op);
    });
    ld.appendChild(diff);
    ligne.appendChild(ld);
    fs3.appendChild(ligne);
    c.appendChild(fs3);

    const fs4 = el('fieldset', 'quiz-reglage');
    fs4.appendChild(el('legend', null, T('generer.consignes')));
    const consignes = el('textarea', 'champ zone');
    consignes.placeholder = T('generer.consignesExemple');
    fs4.appendChild(consignes);
    c.appendChild(fs4);

    const u = C.etat!.reglages.usages.generation;
    c.appendChild(
      el(
        'p',
        'reglages-note',
        T(u.effort ? 'generer.noteEffort' : 'generer.note', {
          modele: u.modele || T('resultats.parDefaut'),
          effort: u.effort,
        }),
      ),
    );

    const boite = ouvrir({
      titre: T('generer.titre'),
      contenu: c,
      classe: 'large',
      actions: [
        {
          libelle: T('commun.annuler'),
          classe: 'discret',
          action: function (f) {
            f();
          },
        },
        { espace: true },
        {
          libelle: T('generer.generer'),
          classe: 'principal',
          icone: 'generer',
          action: function () {
            const sujet = c.querySelector<HTMLInputElement>('input[name=gen-sujet]:checked')!.value;
            const options = {
              sujet: sujet,
              sujetTexte: autre.value.trim(),
              types: Array.prototype.filter
                .call(types.querySelectorAll('input'), function (i: HTMLInputElement) {
                  return i.checked;
                })
                .map(function (i: HTMLInputElement) {
                  return i.value;
                }),
              nombre: Number(nombre.value),
              difficulte: diff.value,
              consignes: consignes.value.trim(),
            };
            if (sujet === 'autre' && !options.sujetTexte) {
              O.notifier(T('generer.preciser'), 'erreur');
              return;
            }
            if (!options.types.length) {
              O.notifier(T('generer.cocherType'), 'erreur');
              return;
            }
            C.generer(options, o.page)
              .then(function (t) {
                O.ecrireMemoire(CLE_TACHE, { id: t.id, page: t.page, debut: Date.now() });
                boite.fermer();
                suivre(t.id);
              })
              .catch(function (e) {
                O.notifier(e.message, 'erreur');
              });
          },
        },
      ],
    });
  }

  // Suivi d'une génération : journal, durée, annulation, lien vers le quiz créé
  function suivre(id: string) {
    const C = A.connexion;
    const c = el('div', 'suivi');
    const etat = el('p', 'suivi-etat', T('suivi.demarrage'));
    const journal = el('ol', 'suivi-journal');
    c.appendChild(etat);
    c.appendChild(journal);
    let minuteur: number | null = null;
    const boite = ouvrir({
      titre: T('suivi.titre'),
      contenu: c,
      classe: 'large',
      actions: [
        {
          libelle: T('suivi.arreter'),
          classe: 'discret',
          action: function () {
            C.annulerTache(id).then(maj);
          },
        },
        { espace: true },
        {
          libelle: T('suivi.masquer'),
          action: function (f) {
            f();
          },
        },
      ],
      surFermeture: function () {
        clearTimeout(minuteur as number);
      },
    });
    function maj() {
      C.tache(id)
        .then(function (t) {
          journal.innerHTML = '';
          t.journal.slice(-40).forEach(function (l) {
            const li = el('li', 'suivi-' + l.type);
            li.appendChild(el('span', 'suivi-temps', O.chrono(l.t)));
            li.appendChild(el('span', null, l.texte));
            journal.appendChild(li);
          });
          journal.scrollTop = journal.scrollHeight;
          const ecoule = O.chrono((t.fin || Date.now()) - t.debut);
          if (t.etat === 'en_cours') {
            etat.textContent = T('suivi.travaille', { duree: ecoule });
            minuteur = setTimeout(maj, 2000);
            return;
          }
          O.supprimerMemoire(CLE_TACHE);
          if (t.etat === 'terminee') {
            etat.innerHTML = '';
            etat.className = 'suivi-etat ok';
            etat.appendChild(document.createTextNode(T('suivi.cree', { duree: ecoule })));
            const a = el('a', null, (t.fichier as string).split('/').pop());
            a.href = C.urlServeur(t.fichier);
            etat.appendChild(a);
            boite.actions([
              { espace: true },
              {
                libelle: T('commun.fermer'),
                action: function (f) {
                  f();
                },
              },
              {
                libelle: T('suivi.ouvrir'),
                classe: 'principal',
                action: function () {
                  location.href = a.href;
                },
              },
            ]);
          } else {
            etat.className = 'suivi-etat ko';
            etat.textContent =
              (t.etat === 'annulee'
                ? T('suivi.arretee')
                : T('suivi.echec', { erreur: t.erreur || T('suivi.erreurInconnue') })) +
              ' (' +
              ecoule +
              ')';
            boite.actions([
              { espace: true },
              {
                libelle: T('commun.fermer'),
                classe: 'principal',
                action: function (f) {
                  f();
                },
              },
            ]);
          }
        })
        .catch(function (e) {
          etat.textContent = T('suivi.impossible', { message: e.message });
          O.supprimerMemoire(CLE_TACHE);
        });
    }
    maj();
    return boite;
  }

  // Au chargement d'une page : une génération lancée précédemment est-elle en cours ?
  function tacheEnCours() {
    const t = O.lireMemoire<{ id: string; page: string; debut: number }>(CLE_TACHE);
    if (!t || !A.connexion.enLigne) return Promise.resolve(null);
    return A.connexion.tache(t.id).catch(function () {
      O.supprimerMemoire(CLE_TACHE);
      return null;
    });
  }

  A.dialogues = {
    ouvrir: ouvrir,
    confirmer: confirmer,
    serveur: serveur,
    reglages: reglages,
    menuIa: menuIa,
    configurerIa: configurerIa,
    generer: generer,
    suivre: suivre,
    tacheEnCours: tacheEnCours,
  };
})(window.QuizApp);
