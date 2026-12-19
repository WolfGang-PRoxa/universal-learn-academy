/* Emplacements des fichiers de l'application (2.15.0, construction par electron-vite).
   Le code construit (out/main) et les sources (src/main) sont tous deux à deux niveaux
   sous app/ : les mêmes chemins valent pour l'application lancée, installée (app.asar)
   et pour les tests, qui chargent les sources. */

import path from 'node:path';

const APP = path.join(__dirname, '..', '..');

// Fichiers livrés tels quels : documentation (Markdown) et icône (resources/)
export const RESSOURCES = path.join(APP, 'resources');
export const ICONE = path.join(APP, 'resources', 'icone.png');
export const ICONE_ICO = path.join(APP, 'build', 'icon.ico');

export type Fenetre = 'parametres' | 'doc' | 'guide' | 'langue' | 'proposition';

/** Page d'une fenêtre construite par Vite (out/renderer/<nom>/index.html). */
export const page = (nom: Fenetre): string => path.join(__dirname, '..', 'renderer', nom, 'index.html');

/** Pont (préchargement) d'une fenêtre, en CommonJS (out/preload/<nom>.cjs). */
export const pont = (nom: 'parametres' | 'langue' | 'proposition'): string =>
  path.join(__dirname, '..', 'preload', nom + '.cjs');
