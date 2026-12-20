/* ==========================================================================
   Programme de bureau d'Universal Learn Academy (_outils/app)
   --------------------------------------------------------------------------
   Le portail, les cours, les quiz et les TD dans leur propre fenêtre, sans
   navigateur ni terminal. Les pages et le serveur sont ceux de lancer.bat ;
   l'application ajoute la fenêtre, le menu et ce qu'un navigateur donnait
   d'office (voir fenetres.js).

   Ce fichier est chargé par l'amorce (amorce/main.js) une fois Electron prêt.
   ========================================================================== */

import electron = require('electron');
import fs = require('fs');
import path = require('path');
import serveur = require('./serveur');
import fenetres = require('./fenetres');
import menu = require('./menu');
import textes = require('./textes');

const { app, dialog, shell, BrowserWindow, Menu, Notification } = electron;
const { construireMenu } = menu;
const { t } = textes;

type Tache = Parameters<Parameters<typeof serveur.surveillerTaches>[0]>[0];

const ID_APP = 'fr.studies.app';

function creerRaccourcis(): void {
  if (process.platform !== 'win32') return;
  const lien = {
    target: process.execPath,
    cwd: path.dirname(process.execPath),
    appUserModelId: ID_APP,
    icon: process.execPath,
    iconIndex: 0,
    description: 'Cours, quiz et TD interactifs',
  };
  const menuDemarrer = path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs');
  for (const folder of [app.getPath('desktop'), menuDemarrer]) {
    shell.writeShortcutLink(path.join(folder, 'ULA (dev).lnk'), 'create', lien);
    removeLegacyShortcut(path.join(folder, 'Studies.lnk'));
  }
}

// Raccourcis « Studies » de l'ancienne copie (jusqu'à la version 1.0.0 de ce programme) :
// retirés quand ils mènent à un exécutable Studies.exe qui n'existe plus
function removeLegacyShortcut(file: string): void {
  try {
    if (!fs.existsSync(file)) return;
    const target = String(shell.readShortcutLink(file).target || '');
    if (/studies\.exe$/i.test(target) && !fs.existsSync(target)) fs.rmSync(file, { force: true });
  } catch (e) {
    /* raccourci illisible : laissé */
  }
}

// Prévient quand une génération de quiz se termine alors que l'application n'a pas la main
function prevenirFinDeTache(tache: Tache): void {
  if (BrowserWindow.getFocusedWindow()) return;
  if (tache.etat !== 'terminee' && tache.etat !== 'erreur') return;
  const n = new Notification(
    tache.etat === 'terminee'
      ? { title: t('notif.quizPret'), body: path.basename(String(tache.fichier)) }
      : { title: t('notif.quizInterrompu'), body: t('notif.quizDetail') },
  );
  if (tache.etat === 'terminee') n.on('click', () => fenetres.ouvrir(serveur.adresse() + String(tache.fichier)));
  n.show();
}

function surArretServeur(code: number | null): void {
  if (hote && hote.log) hote.log.error('server', `local server stopped (code ${code}), see ${serveur.JOURNAL}`);
  const choix = dialog.showMessageBoxSync({
    type: 'error',
    title: 'Universal Learn Academy',
    message: t('dialogue.serveurArrete', { code }),
    detail: t('dialogue.serveurDetail'),
    buttons: [t('dialogue.relancer'), t('dialogue.voirJournal'), t('menu.quitter')],
    defaultId: 0,
    cancelId: 2,
  });
  if (choix === 1) void shell.openPath(serveur.JOURNAL);
  if (choix === 2) return app.quit();
  void demarrerServeur(BrowserWindow.getAllWindows().find((w) => !w.studiesAnnexe) || fenetres.ecranAttente());
}

async function demarrerServeur(fenetre: electron.BrowserWindow): Promise<void> {
  try {
    const adresse = await serveur.demarrer({ journal: (l) => fenetres.noter(fenetre, l), surArret: surArretServeur });
    if (!adresse) return;
    fenetres.relier(adresse);
    await fenetres.afficherPageDeDepart(fenetre);
    serveur.surveillerTaches(prevenirFinDeTache);
  } catch (erreur) {
    const e = erreur as Error;
    if (hote && typeof hote.showError === 'function') {
      await hote
        .showError({
          scope: 'server',
          message: t('dialogue.serveurEchecMessage'),
          detail: t('dialogue.serveurEchecAide'),
          error: Object.assign(e, { message: `${e.message} (server log: ${serveur.JOURNAL})` }),
        })
        .catch(() => {});
    } else {
      dialog.showErrorBox(
        'Universal Learn Academy',
        t('dialogue.serveurEchec', { message: e.message, journal: serveur.JOURNAL }),
      );
    }
    app.quit();
  }
}

// Application installée (studies/app) : son hôte publie global.studiesHote avant
// de charger ce fichier (paramètres, mises à jour, fenêtre au lancement). Sans
// hôte (lancer-app.bat), tout se passe comme avant.
const hote = global.studiesHote || null;

app.setAppUserModelId((hote && hote.idApp) || ID_APP);
if (!hote && process.argv.includes('--raccourcis')) creerRaccourcis();

app.on('second-instance', () => {
  const f = BrowserWindow.getAllWindows().find((w) => !w.studiesAnnexe);
  if (!f) return;
  if (f.isMinimized()) f.restore();
  // Cachée en arrière-plan (application installée) : elle revient
  if (!f.isVisible()) f.show();
  f.focus();
});

// Petit délai : les pages enregistrent le travail en cours en se fermant (pagehide),
// et le serveur doit encore être là pour le recevoir
app.on('window-all-closed', () => setTimeout(() => app.quit(), 300));

let arretFait = false;
app.on('will-quit', (e) => {
  if (arretFait) return;
  e.preventDefault();
  void serveur.arreter().finally(() => {
    arretFait = true;
    app.quit();
  });
});

Menu.setApplicationMenu(construireMenu());
// Langue changée dans l'application installée : menu refait dans la nouvelle langue
if (hote && typeof hote.surLangue === 'function') hote.surLangue(() => Menu.setApplicationMenu(construireMenu()));
fenetres.preparerSession();
void demarrerServeur(fenetres.ecranAttente());
