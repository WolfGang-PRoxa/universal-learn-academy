/* Passerelle entre la barre de recherche (recherche.html) et le processus principal. */

import electron = require('electron');

const { contextBridge, ipcRenderer } = electron;

contextBridge.exposeInMainWorld('recherche', {
  chercher: (texte: string, avant: boolean) => ipcRenderer.send('recherche:chercher', texte, avant),
  fermer: () => ipcRenderer.send('recherche:fermer'),
  surOuverture: (rappel: (textes: Record<string, string>) => void) =>
    ipcRenderer.on('recherche:ouvrir', (_e, textes: Record<string, string>) => rappel(textes)),
  surResultat: (rappel: (position: number, total: number) => void) =>
    ipcRenderer.on('recherche:resultat', (_e, position: number, total: number) => rappel(position, total)),
});
