/* Fond des fenêtres selon le thème (2.17.0)

   Electron peint le fond d'une fenêtre avant sa page, et le montre aussi pendant un
   redimensionnement ou un changement de page. Ce fond suit le thème affiché : le réglage
   « Selon Windows / Clair / Sombre » (nativeTheme.themeSource, main.ts) et, selon Windows, le
   mode clair ou sombre du système. À chaque changement (événement « updated » de nativeTheme),
   toutes les fenêtres reprennent la couleur de leur page, sans relancer, comme dans Modding
   Manager 2.10.0.

   Deux familles de couleurs : le fond des pages (cours, accueil, outils, documentation, comme
   --fond de la charte) et celui des petits panneaux sans redimensionnement (choix de la langue,
   proposition de synchronisation, comme --surface des paramètres). Une fenêtre sans couleurs
   déclarées prend celles des pages : c'est le cas des fenêtres de cours du programme des outils
   (_outils/app/fenetres.ts). */

import { BrowserWindow, nativeTheme } from 'electron';

export interface CouleursFond {
  clair: string;
  sombre: string;
}

/** Fond des pages : --fond de la charte (cours.css) et des paramètres. */
export const FOND_PAGE: CouleursFond = { clair: '#fafaf8', sombre: '#131417' };
/** Fond des petits panneaux (langue, proposition de synchronisation) : --surface. */
export const FOND_PANNEAU: CouleursFond = { clair: '#ffffff', sombre: '#1b1c20' };

/** Couleur à peindre pour ces couleurs, d'après le thème affiché en ce moment. */
export function couleur(couleurs: CouleursFond = FOND_PAGE, sombre = nativeTheme.shouldUseDarkColors): string {
  return sombre ? couleurs.sombre : couleurs.clair;
}

/** Couleurs de la fenêtre : celles qu'elle a déclarées, sinon celles des pages. */
export function couleursDe(f: BrowserWindow): CouleursFond {
  return f.ulaFond || FOND_PAGE;
}

/** Retient les couleurs d'une fenêtre, pour les changements de thème à venir. */
export function declarer(f: BrowserWindow, couleurs: CouleursFond): void {
  f.ulaFond = couleurs;
}

/** Repeint le fond de toutes les fenêtres ouvertes d'après le thème affiché. */
export function repeindre(): void {
  for (const f of BrowserWindow.getAllWindows()) {
    if (f.isDestroyed()) continue;
    f.setBackgroundColor(couleur(couleursDe(f)));
  }
}

let installe = false;
/** Suit les changements de thème (réglage de l'application ou mode de Windows). */
export function suivre(): void {
  if (installe) return;
  installe = true;
  nativeTheme.on('updated', repeindre);
}
