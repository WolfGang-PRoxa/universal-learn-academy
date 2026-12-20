/* ==========================================================================
   Atelier · démarrage (dernier module chargé)
   --------------------------------------------------------------------------
   Signale que l'atelier est chargé (Atelier.charge : le démarrage du quiz
   l'attend pour ajouter le type « atelier »), attend la détection du
   serveur local par l'outil de quiz (QuizApp.pret), charge le travail
   enregistré, puis crée un espace de travail par bloc de la page :

     <div class="atelier" id="td1-ex2-mr" data-editeur="relationnel">
       <script type="application/json">{ "depart": …, "solution": … }</script>
     </div>

   Les jeux de données SQL partagés par la page sont dans
     <script type="application/json" id="atelier-jeux">{ "nom": { "titre", "description", "script" } }</script>
   ========================================================================== */
(function (A: Atelier) {
  'use strict';

  const N = A.noyau;
  A._charge!();
  A.espaces = [];

  function lireJson<T>(script: Element | null, quoi: string): T | null {
    if (!script) return {} as T;
    try {
      return JSON.parse(script.textContent!);
    } catch (e) {
      console.error('[atelier] JSON illisible (' + quoi + ') :', (e as Error).message);
      return null;
    }
  }

  function texte(noeud: Element | null): string {
    if (!noeud) return '';
    const q = window.QuizApp;
    return q && q.outils ? q.outils.texteDe(noeud.innerHTML) : noeud.textContent.trim();
  }

  // Énoncé de l'exercice : le bloc exercice qui précède l'atelier (précédé de l'énoncé général
  // de la section quand la question a son propre bloc), sinon le texte de la section
  function enonceDe(bloc: HTMLElement): string {
    let n = bloc.previousElementSibling;
    while (n) {
      if (n.classList && n.classList.contains('exercice')) {
        const sec = bloc.closest('section'),
          premier = sec && sec.querySelector('.bloc.exercice');
        return premier && premier !== n && premier.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING
          ? texte(premier) + '\n\n' + texte(n)
          : texte(n);
      }
      if (/^H[1-4]$/.test(n.tagName)) break;
      n = n.previousElementSibling;
    }
    const parent = bloc.closest('.bloc.exercice');
    if (parent) return texte(parent);
    const section = bloc.closest('section');
    if (!section) return '';
    const morceaux: string[] = [];
    Array.prototype.forEach.call(section.children, function (c) {
      if (c === bloc || c.classList.contains('atelier') || c.tagName === 'DETAILS') return;
      if (c.compareDocumentPosition(bloc) & Node.DOCUMENT_POSITION_FOLLOWING) morceaux.push(texte(c));
    });
    return morceaux.join('\n').slice(-4000);
  }

  function sectionDe(bloc: HTMLElement): string {
    let n: HTMLElement | null = bloc,
      titre = '';
    while (n && !titre) {
      let p = n.previousElementSibling;
      // Titre sans l'ancre « # » ajoutée par la charte ni la référence aux diapos
      while (p && !titre) {
        if (/^H[23]$/.test(p.tagName))
          titre = p.textContent
            .replace(/\s*#\s*$/, '')
            .replace(/\s*(diapos?|p\.)\s[\d–-]+.*$/, '')
            .trim();
        p = p.previousElementSibling;
      }
      n = n.parentElement;
      if (n && n.tagName === 'MAIN') break;
    }
    return titre;
  }

  function infosPage() {
    const surtitre = document.querySelector('.entete .surtitre');
    const fil = Array.prototype.map
      .call(document.querySelectorAll('.barre .fil > span, .barre .fil > a'), function (x) {
        return x.textContent.trim();
      })
      .filter(Boolean) as string[];
    const h1 = document.querySelector('h1');
    return {
      titre: h1 ? h1.textContent.trim() : document.title,
      niveau: fil[0] || '',
      matiere: fil[1] || (surtitre ? surtitre.textContent.trim() : ''),
    };
  }

  function instancier(bloc: HTMLElement, commun: CommunPage) {
    if (bloc.dataset.atelierPret) return;
    bloc.dataset.atelierPret = '1';
    const script = bloc.querySelector(':scope > script[type="application/json"]');
    const config = lireJson<ConfigAtelier>(script, bloc.id || 'atelier');
    if (!config) {
      bloc.appendChild(
        N.el(
          'p',
          'atelier-alerte',
          A.tr(
            "Cet atelier ne peut pas s'afficher : ses données JSON sont illisibles.",
            'This workshop cannot be shown: its JSON data cannot be read.',
          ),
        ),
      );
      return;
    }
    config.editeur = config.editeur || bloc.dataset.editeur!;
    config.id = config.id || bloc.id || bloc.dataset.id;
    config.mode = config.mode || (bloc.dataset.mode as ModeEspace);
    if (!config.id) console.warn('[atelier] bloc sans identifiant : son travail ne pourra pas être enregistré.', bloc);
    const esp = new A.Espace(bloc, config, {
      page: commun.page,
      jeux: commun.jeux,
      sauvegarde: config.id ? commun.sauvegarde : null,
      etat: config.id ? commun.sauvegarde.lire(config.id) : null,
      titrePage: commun.infos.titre,
      matiere: commun.infos.matiere,
      niveau: commun.infos.niveau,
      enonce: function () {
        return config!.enonce ? config!.enonce : enonceDe(bloc);
      },
      section: function () {
        return sectionDe(bloc);
      },
    });
    A.espaces.push(esp);
  }

  function demarrer() {
    const blocs = document.querySelectorAll('div.atelier[data-editeur]');
    if (!blocs.length) return;
    const q = window.QuizApp;
    const page = q && q.connexion ? q.connexion.page() : location.pathname;
    const ids: Record<string, boolean> = {};
    Array.prototype.forEach.call(blocs, function (b) {
      if (b.id && ids[b.id]) console.error('[atelier] identifiant en double : « ' + b.id + ' »');
      ids[b.id] = true;
    });
    const commun: CommunPage = {
      page: page,
      jeux: lireJson<Record<string, JeuSql>>(document.getElementById('atelier-jeux'), 'atelier-jeux') || {},
      sauvegarde: new A.Sauvegarde(page),
      infos: infosPage(),
    };
    commun.sauvegarde.charger().then(function () {
      Array.prototype.forEach.call(blocs, function (b) {
        try {
          instancier(b, commun);
        } catch (e) {
          console.error('[atelier]', e);
          b.appendChild(
            N.el(
              'p',
              'atelier-alerte',
              A.tr("Erreur à l'affichage de cet atelier : ", 'Error while showing this workshop: ') +
                (e as Error).message,
            ),
          );
        }
      });
    });
  }

  function attendreQuiz() {
    const q = window.QuizApp;
    return q && q.pret ? q.pret : Promise.resolve();
  }

  function lancer() {
    attendreQuiz().then(demarrer);
  }
  // Langue de l'application changée : les espaces des TD refont leurs textes (ceux des quiz
  // sont recréés avec la question par l'outil de quiz)
  document.addEventListener('ula:langue', function () {
    A.espaces.forEach(function (esp) {
      try {
        esp.reconstruire();
      } catch (e) {
        console.error('[atelier]', e);
      }
    });
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lancer);
  else lancer();
})(window.Atelier as Atelier);
