/* Passerelle entre le cadre de suivi des soumissions (_outils/ula/cadre-soumission.html,
   posé en bas à droite de la fenêtre des cours) et le processus principal. */

import electron = require('electron');

const { contextBridge, ipcRenderer } = electron;

contextBridge.exposeInMainWorld('cadreSoumission', {
  taille: (hauteur: unknown) => ipcRenderer.send('cadre:taille', Number(hauteur) || 0),
  masquer: () => ipcRenderer.send('cadre:masquer'),
  ouvrir: (ancre?: string) => ipcRenderer.send('cadre:ouvrir', String(ancre || '')),
});
