import { resolve } from 'node:path';
import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';

import { scriptPlugin } from './scripts/script-plugin.ts';

/**
 * Construction de l'application installée (2.15.0), dans out/ :
 *  - main : processus principal, en CommonJS (le programme des outils, _outils/app/principal.js,
 *    est chargé par `require` depuis la copie locale des outils, à un chemin connu seulement à
 *    l'exécution) ;
 *  - preload : un pont par fenêtre, en CommonJS (seul format accepté avec `sandbox: true`) ;
 *  - renderer : les fenêtres (paramètres, documentation, paramétrage guidé, choix de la
 *    langue, proposition de synchronisation), une page Vite chacune, en React.
 * La documentation (Markdown) et l'icône restent dans resources/, lues à l'exécution. Les
 * scripts injectés dans les pages (src/renderer/injecte) sont compilés par scriptPlugin.
 */
const RENDERER = resolve(__dirname, 'src/renderer');
const FENETRES = ['parametres', 'doc', 'guide', 'langue', 'proposition'];
const PONTS = ['parametres', 'langue', 'proposition'];

export default defineConfig({
  main: {
    plugins: [scriptPlugin()],
    build: {
      rolldownOptions: {
        input: { index: resolve(__dirname, 'src/main/main.ts') },
        output: { format: 'cjs' },
      },
    },
  },
  preload: {
    build: {
      rolldownOptions: {
        input: Object.fromEntries(PONTS.map((nom) => [nom, resolve(__dirname, `src/preload/${nom}.ts`)])),
        output: { format: 'cjs', entryFileNames: '[name].cjs' },
      },
    },
  },
  renderer: {
    root: RENDERER,
    plugins: [react()],
    build: {
      // Code et styles lisibles, comme avant la construction (journal, outils de développement)
      minify: false,
      cssMinify: false,
      // Les pages gardent leurs chemins (out/renderer/<fenêtre>/index.html)
      rolldownOptions: {
        input: Object.fromEntries(FENETRES.map((nom) => [nom, resolve(RENDERER, nom, 'index.html')])),
      },
    },
  },
});
