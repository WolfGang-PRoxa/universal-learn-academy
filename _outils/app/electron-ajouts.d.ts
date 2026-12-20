// Propriétés que le programme des outils pose sur les fenêtres d'Electron (fenetres.ts).

import type { WebContentsView } from 'electron';

declare global {
  namespace Electron {
    interface BrowserWindow {
      /** Fenêtre de l'application installée (langue, documentation…) : pas une fenêtre de cours. */
      studiesAnnexe?: boolean;
      /** Dernière page du serveur local affichée (rouverte au lancement suivant). */
      pageCourante?: string | null;
      /** Code HTTP de la dernière page chargée. */
      statutPage?: number;
      /** Dernière page de cours (avec la barre de la charte), pour la barre de secours. */
      dernierCours?: { url: string; titre: string };
      /** Recherche dans la page (Ctrl+F). */
      recherche?: WebContentsView;
      rechercheAffichee?: boolean;
      /** Cadre de suivi des soumissions. */
      cadre?: WebContentsView;
      cadreAffiche?: boolean;
      cadreHauteur?: number;
      /** Fermeture déjà confirmée malgré une génération de quiz en cours. */
      fermetureConfirmee?: boolean;
    }
  }
}

export {};
