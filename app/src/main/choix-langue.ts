/* ==========================================================================
   Choix de la langue au premier lancement (version 2.6.0)
   --------------------------------------------------------------------------
   Tant que le réglage « langue » n'est pas fixé, une petite fenêtre au style de
   l'application (langue/), centrée sur l'écran, le demande avant tout le
   reste : c'est le premier écran après l'installation. La langue du système
   est proposée. Fermée sans choix (croix, Échap), la langue du système sert
   pour cette fois et la question revient au lancement suivant.
   ========================================================================== */

import { ipcMain } from 'electron';
import type { IpcMainInvokeEvent } from 'electron';

import * as chemins from './chemins';
import * as i18n from './i18n';
import * as annexe from './annexe';
import type { InfosChoixLangue, Langue } from '../shared/api';

const LARGEUR = 520;
let enCours: { reponse: Promise<Langue | null> } | null = null;

/** Langue choisie, ou null si la fenêtre a été fermée sans choix. */
export function demander(): Promise<Langue | null> {
  if (enCours) return enCours.reponse;
  let repondre: (choix: Langue | null) => void = () => {};
  const reponse = new Promise<Langue | null>((r) => {
    repondre = r;
  });
  const f = annexe.creer({
    page: chemins.page('langue'),
    preload: chemins.pont('langue'),
    titre: 'Universal Learn Academy',
    largeur: LARGEUR,
    hauteur: 300,
    min: { width: LARGEUR, height: 200 },
    redimensionnable: false,
  });
  let choix: Langue | null = null;
  const depuis = (e: IpcMainInvokeEvent): boolean => e.sender === f.webContents;
  const infos = (e: IpcMainInvokeEvent): InfosChoixLangue | null =>
    depuis(e) ? { langues: i18n.LANGUES.map(({ code, nom }) => ({ code, nom })), proposee: i18n.langue() } : null;
  const choisir = (e: IpcMainInvokeEvent, code: Langue): void => {
    if (!depuis(e) || !i18n.LANGUES.some((l) => l.code === code)) return;
    choix = code;
    i18n.definir(code);
    if (!f.isDestroyed()) f.close();
  };
  const taille = (e: IpcMainInvokeEvent, hauteur: number): void => {
    if (depuis(e)) annexe.ajuster(f, LARGEUR, hauteur);
  };
  ipcMain.handle('langue:infos', infos);
  ipcMain.handle('langue:choisir', choisir);
  ipcMain.handle('langue:taille', taille);
  f.webContents.on('before-input-event', (_e, entree) => {
    if (entree.type === 'keyDown' && entree.key === 'Escape' && !f.isDestroyed()) f.close();
  });
  f.on('closed', () => {
    for (const canal of ['langue:infos', 'langue:choisir', 'langue:taille']) ipcMain.removeHandler(canal);
    enCours = null;
    repondre(choix);
  });
  enCours = { reponse };
  return reponse;
}
