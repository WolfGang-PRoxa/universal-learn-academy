/* ==========================================================================
   Fenêtres annexes au style de l'application (version 2.6.0)
   --------------------------------------------------------------------------
   Choix de la langue, paramétrage guidé, documentation : des fenêtres de
   l'hôte, au style des paramètres (jetons et boutons de parametres.css),
   centrées sur la fenêtre des cours, ou sur l'écran principal si elle est
   cachée ou pas encore ouverte, sans jamais déborder de la zone de travail.
   Même logique que la proposition de synchronisation (synchro.ts).

   Une fenêtre annexe porte studiesAnnexe = true : le programme des outils
   (fenetres.js) ne la compte pas parmi les fenêtres de cours.
   ========================================================================== */

import { BrowserWindow, screen, shell } from 'electron';

import * as chemins from './chemins';
import * as fond from './fond-fenetre';
import type { Rectangle } from '../shared/api';

type Taille = { width: number; height: number };

/** Fenêtre des cours visible, s'il y en a une. */
export function fenetreDesCours(): BrowserWindow | null {
  return (
    BrowserWindow.getAllWindows().find(
      (w) => !w.isDestroyed() && !w.studiesAnnexe && w.isVisible() && !w.isMinimized(),
    ) || null
  );
}

/**
 * Bornes d'une fenêtre de taille donnée, centrée sur la fenêtre des cours (ou
 * l'écran principal). largeur et hauteur : pixels, ou fraction (< 1) de la zone de
 * travail de l'écran ; min et max bornent le résultat.
 */
export function bornesCentrees({
  largeur,
  hauteur,
  min = { width: 420, height: 240 },
  max = { width: 1600, height: 1100 },
}: {
  largeur: number;
  hauteur: number;
  min?: Taille;
  max?: Taille;
}): { parent: BrowserWindow | null; bornes: Rectangle } {
  const parent = fenetreDesCours();
  const zone = (parent ? screen.getDisplayMatching(parent.getBounds()) : screen.getPrimaryDisplay()).workArea;
  const mesure = (v: number, total: number, mi: number, ma: number): number =>
    Math.min(total, Math.max(mi, Math.min(ma, Math.round(v < 1 ? total * v : v))));
  const width = mesure(largeur, zone.width, min.width, max.width);
  const height = mesure(hauteur, zone.height, min.height, max.height);
  const ref = parent ? parent.getBounds() : zone;
  const x = Math.min(Math.max(Math.round(ref.x + (ref.width - width) / 2), zone.x), zone.x + zone.width - width);
  const y = Math.min(Math.max(Math.round(ref.y + (ref.height - height) / 2), zone.y), zone.y + zone.height - height);
  return { parent, bornes: { x, y, width, height } };
}

export interface OptionsAnnexe {
  /** Chemin du HTML (chemins.page). */
  page: string;
  /** Pont de la fenêtre (chemins.pont). */
  preload: string;
  titre: string;
  /** Pixels, ou fraction (< 1) de la zone de travail. */
  largeur: number;
  hauteur: number;
  min?: Taille;
  redimensionnable?: boolean;
  modale?: boolean;
  /** Facteur d'échelle appliqué à chaque chargement. */
  zoom?: () => number;
  hash?: string;
}

/**
 * Crée une fenêtre annexe.
 * La fenêtre s'affiche quand la page est prête ; les liens https s'ouvrent dans le
 * navigateur du système, toute autre navigation est refusée.
 */
export function creer(o: OptionsAnnexe): BrowserWindow {
  const { parent, bornes } = bornesCentrees({ largeur: o.largeur, hauteur: o.hauteur, min: o.min });
  const redim = o.redimensionnable !== false;
  const f = new BrowserWindow({
    ...bornes,
    parent: o.modale ? parent || undefined : undefined,
    modal: Boolean(o.modale && parent),
    show: false,
    resizable: redim,
    minimizable: redim,
    maximizable: redim,
    fullscreenable: false,
    minWidth: o.min ? o.min.width : undefined,
    minHeight: o.min ? o.min.height : undefined,
    title: o.titre,
    autoHideMenuBar: true,
    useContentSize: !redim,
    backgroundColor: fond.couleur(redim ? fond.FOND_PAGE : fond.FOND_PANNEAU),
    icon: chemins.ICONE,
    webPreferences: { preload: o.preload, contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  f.setMenu(null);
  f.studiesAnnexe = true;
  fond.declarer(f, redim ? fond.FOND_PAGE : fond.FOND_PANNEAU);
  f.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  bloquerNavigation(f);
  if (o.zoom)
    f.webContents.on('did-finish-load', () => {
      if (!f.isDestroyed() && o.zoom) f.webContents.setZoomFactor(o.zoom());
    });
  // Fenêtre de taille fixe : elle s'affiche quand sa page a donné sa hauteur
  // (ajuster()), avec un secours si la page ne le fait pas
  f.once('ready-to-show', () => {
    if (redim) f.show();
    else
      setTimeout(() => {
        if (!f.isDestroyed() && !f.isVisible()) f.show();
      }, 1500);
  });
  void f.loadFile(o.page, o.hash ? { hash: o.hash } : undefined);
  return f;
}

/** Hauteur d'une fenêtre fixe ajustée à son contenu, recentrée, puis affichée. */
export function ajuster(f: BrowserWindow | null | undefined, largeur: number, hauteur: unknown): void {
  if (!f || f.isDestroyed()) return;
  const h = Math.max(200, Math.min(1000, Math.round(Number(hauteur) * f.webContents.getZoomFactor()) || 440));
  f.setContentSize(largeur, h);
  const { bornes } = bornesCentrees({ largeur, hauteur: f.getBounds().height, min: { width: largeur, height: 200 } });
  f.setPosition(bornes.x, bornes.y);
  if (!f.isVisible()) f.show();
}

/** Une fenêtre annexe ne quitte jamais sa page ; recharger cette même page reste
 *  permis (changement de langue : location.reload()). */
export function bloquerNavigation(f: BrowserWindow): void {
  const sansAncre = (u: unknown): string => String(u).split('#')[0];
  f.webContents.on('will-navigate', (e, url) => {
    if (sansAncre(url) !== sansAncre(f.webContents.getURL())) e.preventDefault();
  });
}
