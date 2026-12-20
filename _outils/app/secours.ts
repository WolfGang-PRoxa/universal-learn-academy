/* Barre de secours des pages sans barre de la charte (voir fenetres.js,
   brancherSecours). La fonction n'est pas appelée ici : fenetres.js la convertit
   en texte et l'exécute dans la page. Elle ne doit donc utiliser ni Node ni
   variable de ce fichier, seulement ses paramètres. */

/** Textes et adresses de la barre, préparés par fenetres.js. */
interface OptionsSecours {
  navigation: string;
  precedent: string;
  suivant: string;
  accueil: string;
  adresseAccueil: string;
  /** Le cours d'où vient la page (TD, quiz), s'il y en a un. */
  cours?: string;
  retourCours?: string;
  retourCoursTitre?: string;
}

function barreDeSecours(o: OptionsSecours): void {
  if (!document.body || document.getElementById('ula-secours')) return;
  const n = window.navigation;
  const hote = document.createElement('div');
  hote.id = 'ula-secours';
  const ombre = hote.attachShadow({ mode: 'closed' });
  const css = `
    :host { all: initial; position: fixed; left: 12px; bottom: 12px; z-index: 2147483647; }
    nav { display: flex; gap: 2px; padding: 4px; border-radius: 999px;
      font: 500 13px/1 system-ui, 'Segoe UI', sans-serif;
      background: rgba(250, 250, 248, 0.94); color: #131417;
      border: 1px solid rgba(19, 20, 23, 0.16); box-shadow: 0 2px 10px rgba(0, 0, 0, 0.18); }
    button { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 6px;
      min-height: 30px; min-width: 30px; padding: 0 10px; border-radius: 999px; cursor: pointer;
      max-width: 22em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    button.icone { padding: 0; justify-content: center; font-size: 16px; }
    button:hover { background: rgba(19, 20, 23, 0.08); }
    button:focus-visible { outline: 2px solid #3a6fd8; outline-offset: 1px; }
    button:disabled { opacity: 0.35; cursor: default; background: none; }
    button[hidden] { display: none; }
    @media (prefers-color-scheme: dark) {
      nav { background: rgba(19, 20, 23, 0.94); color: #fafaf8; border-color: rgba(250, 250, 248, 0.18); }
      button:hover { background: rgba(250, 250, 248, 0.12); }
    }
    @media print { :host { display: none; } }`;
  try {
    const feuille = new CSSStyleSheet();
    feuille.replaceSync(css);
    ombre.adoptedStyleSheets = [feuille];
  } catch (e) {
    const style = document.createElement('style');
    style.textContent = css;
    ombre.append(style);
  }
  const barre = document.createElement('nav');
  barre.setAttribute('aria-label', o.navigation);
  function bouton(texte: string, titre: string, action: () => void, icone = false): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = texte;
    b.title = titre;
    b.setAttribute('aria-label', titre);
    if (icone) b.className = 'icone';
    b.addEventListener('click', action);
    barre.append(b);
    return b;
  }
  const precedent = bouton('←', o.precedent, () => history.back(), true);
  const suivant = bouton('→', o.suivant, () => history.forward(), true);
  if (o.cours) {
    const cours = o.cours;
    const sansAncre = (u: string | null) => (u ?? '').split('#')[0];
    bouton('↩ ' + o.retourCours, o.retourCoursTitre ?? '', () => {
      // Revenir dans l'historique plutôt que d'y ajouter une page : Précédent
      // ramène ensuite là où on était avant le cours
      if (n) {
        const avant = n
          .entries()
          .filter((e) => e.index < (n.currentEntry?.index ?? 0) && sansAncre(e.url) === sansAncre(cours))
          .pop();
        if (avant) {
          void n.traverseTo(avant.key);
          return;
        }
      }
      location.href = cours;
    });
  }
  bouton('⌂ ' + o.accueil, o.accueil, () => {
    location.href = o.adresseAccueil;
  });
  function actualiser() {
    precedent.disabled = n ? !n.canGoBack : history.length < 2;
    suivant.hidden = n ? !n.canGoForward : true;
  }
  actualiser();
  if (n) n.addEventListener('currententrychange', actualiser);
  ombre.append(barre);
  document.body.append(hote);
}

export = barreDeSecours;
