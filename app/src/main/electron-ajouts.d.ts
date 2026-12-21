// Propriétés que l'application pose sur les objets d'Electron.

declare global {
  namespace Electron {
    interface BrowserWindow {
      /** Fenêtre de l'hôte (langue, documentation, proposition…) : pas une fenêtre de cours
       *  pour le programme des outils (_outils/app/fenetres.js). */
      studiesAnnexe?: boolean;
      /** Couleurs du fond de la fenêtre en clair et en sombre (fond-fenetre.ts) ; sans elles,
       *  celles des pages. */
      ulaFond?: import('./fond-fenetre').CouleursFond;
    }
  }
}

export {};
