// Fichier généré depuis recherche-pont.ts par app/scripts/outils-ts.mjs (npm run outils-ts) :
// modifier le .ts, jamais ce fichier.
'use strict';
/* Passerelle entre la barre de recherche (recherche.html) et le processus principal. */

const electron = require('electron');

const { contextBridge, ipcRenderer } = electron;

contextBridge.exposeInMainWorld('recherche', {
  chercher: (texte, avant) => ipcRenderer.send('recherche:chercher', texte, avant),
  fermer: () => ipcRenderer.send('recherche:fermer'),
  surOuverture: (rappel) => ipcRenderer.on('recherche:ouvrir', (_e, textes) => rappel(textes)),
  surResultat: (rappel) => ipcRenderer.on('recherche:resultat', (_e, position, total) => rappel(position, total)),
});
