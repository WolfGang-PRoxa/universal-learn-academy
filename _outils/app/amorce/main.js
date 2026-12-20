// Fichier généré depuis main.ts par app/scripts/outils-ts.mjs (npm run outils-ts) :
// modifier le .ts, jamais ce fichier.
'use strict';
/* Amorce de l'application de développement « ULA (dev) » : seul code embarqué
   dans l'exécutable. Elle retrouve le dossier du dépôt ula (noté par installer.js dans racine.json,
   à côté de l'exécutable) et y charge le vrai programme,
   _outils/app/principal.js : un changement dans le dépôt s'applique donc sans
   réinstaller. Au démarrage de Windows, Google Drive peut ne pas avoir encore
   monté son lecteur : elle patiente, puis propose de réessayer. */

const electron = require('electron');
const fs = require('fs');
const path = require('path');

const { app, dialog } = electron;

const NAME = 'ULA (dev)';
const RACINE_JSON = path.join(path.dirname(process.execPath), 'racine.json');
const ESSAIS = 20,
  PAUSE = 500;

function programme() {
  try {
    const { racine } = JSON.parse(fs.readFileSync(RACINE_JSON, 'utf8'));
    const f = path.join(racine, '_outils', 'app', 'principal.js');
    return fs.existsSync(f) ? f : null;
  } catch (e) {
    return null;
  }
}

// Jusqu'à la version 1.0.0, la copie s'appelait « Studies » : la position de sa
// fenêtre (%APPDATA%\Studies\fenetre.json) est reprise une fois.
function importLegacyWindowState() {
  try {
    const target = path.join(app.getPath('userData'), 'fenetre.json');
    const legacy = path.join(app.getPath('appData'), 'Studies', 'fenetre.json');
    if (fs.existsSync(target) || !fs.existsSync(legacy)) return;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(legacy, target);
  } catch (e) {
    /* position par défaut */
  }
}

async function demarrer() {
  for (let i = 0; i < ESSAIS; i++) {
    const f = programme();
    // Chemin connu à l'exécution seulement : le require de Node
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    if (f) return require(f);
    await new Promise((r) => setTimeout(r, PAUSE));
  }
  const choix = dialog.showMessageBoxSync({
    type: 'warning',
    title: NAME,
    message: 'Le dossier du dépôt ula est introuvable.',
    detail:
      "Google Drive n'a peut-être pas fini de démarrer. Si le dossier a changé de place, relancer lancer-app.bat depuis son nouvel emplacement.",
    buttons: ['Réessayer', 'Quitter'],
    defaultId: 0,
    cancelId: 1,
  });
  return choix === 0 ? demarrer() : app.quit();
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  importLegacyWindowState();
  void app.whenReady().then(demarrer);
}
