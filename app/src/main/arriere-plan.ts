/* Fonctionnement en arrière-plan (version 2.4.0), repris de Modding Manager.

   Fermer la fenêtre ne quitte plus l'application : elle se cache, son icône reste
   dans la zone de notification (en bas à droite de la barre des tâches), le serveur
   local continue de tourner (une génération de quiz va à son terme) et la fenêtre
   se rouvre aussitôt, à la même page. On la quitte vraiment par le menu de l'icône
   (« Quitter »), qui garde l'avertissement sur les générations de quiz en cours.
   La première fois, une bulle le rappelle.

   Réglage « Garder l'application en arrière-plan à la fermeture » (paramètres,
   carte « Arrière-plan » ; activé par défaut). Modding Manager n'a pas de réglage pour
   cela ; il est ajouté ici pour qui préfère que la croix quitte l'application.

   Sous Linux, l'icône n'existe que si le bureau a une zone de notification
   (StatusNotifierItem : KDE, Cinnamon, XFCE, GNOME avec l'extension AppIndicator) :
   sans elle, la croix ferme l'application comme avant. */

import { app, Menu, Notification, Tray, nativeImage } from 'electron';
import type { MenuItemConstructorOptions, NativeImage } from 'electron';
import { execFile } from 'node:child_process';

import * as chemins from './chemins';
import { t } from './i18n';

const NOM = 'Universal Learn Academy';

/** Ce que l'icône sait faire, fourni par main.ts. */
export interface OptionsArrierePlan {
  ouvrir: () => void;
  documentation?: () => void;
  verifierMiseAJour: () => void;
  installer: () => void;
  majStatut?: () => { etat?: string; version?: string | null };
  synchro?: () => { visible?: boolean; enCours?: boolean };
  synchroniser: () => void;
  /** Le réglage « garder en arrière-plan » est-il activé ? */
  actif: () => boolean;
}

let icone: Tray | null = null;
let quitter = false;
let zoneDisponible = process.platform === 'win32' || process.platform === 'darwin';
let options: OptionsArrierePlan | null = null;

// Linux : une zone de notification existe-t-elle ? (sans bloquer : dbus-send en asynchrone)
function detecterZoneLinux(): Promise<boolean> {
  if (process.platform !== 'linux') return Promise.resolve(zoneDisponible);
  return new Promise<boolean>((resolve) => {
    execFile(
      'dbus-send',
      [
        '--session',
        '--print-reply',
        '--dest=org.freedesktop.DBus',
        '/org/freedesktop/DBus',
        'org.freedesktop.DBus.NameHasOwner',
        'string:org.kde.StatusNotifierWatcher',
      ],
      { timeout: 3000 },
      (err, stdout) => {
        zoneDisponible = !err && /boolean true/.test(String(stdout));
        resolve(zoneDisponible);
      },
    );
  });
}

function image(): NativeImage {
  const png = nativeImage.createFromPath(chemins.ICONE);
  if (png.isEmpty()) return png;
  return png.resize({ width: process.platform === 'win32' ? 32 : 24, height: process.platform === 'win32' ? 32 : 24 });
}

/* Windows : l'icône vient du fichier .ico empaqueté (build/icon.ico, 16 à 256 px), dont
   Windows prend la taille qui convient à l'échelle de l'écran. Jusqu'à la 2.4.1, elle était
   extraite de l'exécutable installé (app.getFileIcon) et ne s'affichait pas dans le menu
   des icônes cachées ; cette extraction ne sert plus que de secours. */
async function imageIcone(): Promise<NativeImage> {
  if (process.platform === 'win32') {
    const ico = nativeImage.createFromPath(chemins.ICONE_ICO);
    if (!ico.isEmpty()) return ico;
    if (app.isPackaged) {
      const i = await app.getFileIcon(process.execPath, { size: 'normal' }).catch(() => null);
      if (i && !i.isEmpty()) return i;
    }
  }
  return image();
}

function menu(): Menu {
  const o = options!;
  const maj = o.majStatut ? o.majStatut() : {};
  const synchro = o.synchro ? o.synchro() : {};
  const separateur: MenuItemConstructorOptions = { type: 'separator' };
  return Menu.buildFromTemplate([
    { label: t('m.icone.ouvrir', { nom: NOM }), click: () => o.ouvrir() },
    separateur,
    ...(synchro.visible
      ? [
          {
            label: t(synchro.enCours ? 'p.synchro.enCours' : 'p.synchro.maintenant'),
            enabled: !synchro.enCours,
            click: () => o.synchroniser(),
          },
        ]
      : []),
    maj.etat === 'pret'
      ? { label: t('m.icone.installer', { version: maj.version || '' }).trim(), click: () => o.installer() }
      : { label: t('m.icone.maj'), click: () => o.verifierMiseAJour() },
    ...(o.documentation ? [{ label: t('m.icone.documentation'), click: o.documentation }] : []),
    separateur,
    { label: t('m.icone.quitter', { nom: NOM }), click: () => app.quit() },
  ]);
}

/** Installe l'icône ; false s'il n'y a pas de zone de notification. */
export async function demarrer(opts: OptionsArrierePlan): Promise<boolean> {
  options = opts;
  app.on('before-quit', () => {
    quitter = true;
  });
  await detecterZoneLinux();
  if (!zoneDisponible) return false;
  let tray: Tray;
  try {
    tray = new Tray(await imageIcone());
  } catch {
    zoneDisponible = false;
    return false;
  }
  icone = tray;
  tray.setToolTip(NOM);
  tray.on('click', () => opts.ouvrir());
  tray.on('double-click', () => opts.ouvrir());
  if (process.platform === 'linux') tray.setContextMenu(menu());
  tray.on('right-click', () => icone && icone.popUpContextMenu(menu()));
  app.on('will-quit', () => {
    if (icone) {
      icone.destroy();
      icone = null;
    }
  });
  return true;
}

/** Linux : le menu de l'icône est fixé d'avance ; à refaire quand l'état change. */
export function rafraichir(): void {
  if (icone && process.platform === 'linux') icone.setContextMenu(menu());
}

/** La croix de la dernière fenêtre doit-elle seulement la cacher ? */
export function garder(): boolean {
  return !quitter && Boolean(icone) && Boolean(options && options.actif());
}

/** Fermeture refusée (« Continuer » devant une génération en cours) : la croix recache. */
export function quitterAnnule(): void {
  quitter = false;
}

export function quitte(): boolean {
  return quitter;
}

/** Bulle (Windows) ou notification, la première fois que la fenêtre se cache. */
export function annoncer(): void {
  const titre = t('m.bulle.titre', { nom: NOM });
  const texte = t('m.bulle.texte');
  if (icone && process.platform === 'win32') {
    icone.displayBalloon({ title: titre, content: texte, iconType: 'info', respectQuietTime: true });
  } else if (Notification.isSupported()) {
    new Notification({ title: titre, body: texte, silent: true }).show();
  }
}

/** L'icône est-elle installée ? */
export const zone = (): boolean => Boolean(icone);
