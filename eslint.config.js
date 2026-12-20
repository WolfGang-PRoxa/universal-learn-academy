'use strict';
// ESLint (configuration « flat ») pour app/ et _outils/, lancé depuis app/ (npm run lint,
// npm run check) : ESLint et ses modules sont installés dans app/node_modules.
// Règles recommandées de @eslint/js, avec l'environnement de chaque partie :
// - Node : processus principal, scripts et tests de app/, programme des outils
//   (_outils/app), serveurs et outils en ligne de commande de _outils ;
// - navigateur : pages des fenêtres de app/ (modules ES, construites par Vite :
//   app/src/renderer), scripts des pages des outils (quiz, atelier, charte, accueil, suivi) ;
// - ponts (preload) : Node et navigateur ;
// - TypeScript (conversion progressive, standard du 21/11/2026) : règles recommandées de
//   typescript-eslint, sur les fichiers .ts et .tsx seulement ; règles des hooks de React sur
//   les fenêtres de app/ (.tsx) ;
// - outils en TypeScript (phase B) : le .js compilé à côté de chaque .ts (app/scripts/outils-ts.mjs)
//   n'est pas vérifié, seul le .ts l'est.

const fs = require('node:fs');
const { createRequire } = require('node:module');
const path = require('node:path');

const requireApp = createRequire(path.join(__dirname, 'app', 'package.json'));
const js = requireApp('@eslint/js');
const globals = requireApp('globals');
const tseslint = requireApp('typescript-eslint');
const reactHooks = requireApp('eslint-plugin-react-hooks');

// Scripts classiques des pages des outils : ils partagent des globales entre fichiers
// (window.QuizApp, window.Atelier…), et certains s'exportent aussi pour Node (tests, vm).
const pagesOutils = [
  '_outils/atelier/assets/**/*.js',
  '_outils/charte/assets/**/*.js',
  '_outils/quiz/assets/**/*.js',
  '_outils/todo/assets/**/*.js',
  '_outils/ula/assets/**/*.js',
];

// Les .js générés depuis un .ts sous _outils (même nom, même dossier)
function generes(dossier, relatif = '_outils') {
  const trouves = [];
  for (const entree of fs.readdirSync(dossier, { withFileTypes: true })) {
    const chemin = path.join(dossier, entree.name);
    if (entree.isDirectory()) {
      if (!['node_modules', 'vendor', 'quiz_results', 'td_results'].includes(entree.name))
        trouves.push(...generes(chemin, `${relatif}/${entree.name}`));
    } else if (/(?<!\.d)\.ts$/.test(entree.name) && fs.existsSync(chemin.replace(/\.ts$/, '.js')))
      trouves.push(`${relatif}/${entree.name.replace(/\.ts$/, '.js')}`);
  }
  return trouves;
}

module.exports = [
  {
    ignores: [
      ...generes(path.join(__dirname, '_outils')),
      '**/node_modules/',
      'app/dist/',
      'app/out/',
      'app/release/',
      'app/.contenu/',
      'app/.outils/',
      'app/.catalogue/',
      '_outils/charte/vendor/',
    ],
  },
  js.configs.recommended,
  {
    rules: {
      // Le code ignore volontairement beaucoup d'erreurs attrapées (`catch (e) {}` : fichier
      // absent, commande introuvable…) : seules les variables et arguments inutilisés comptent.
      // `const { a, ...reste } = objet` sert à écarter a : ignoreRestSiblings.
      'no-unused-vars': ['error', { caughtErrors: 'none', ignoreRestSiblings: true }],
    },
  },
  {
    files: ['**/*.js', '**/*.cjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'commonjs', globals: { ...globals.node } },
  },
  {
    files: ['**/*.mjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.node } },
  },
  {
    files: ['app/src/renderer/**/*.js'],
    languageOptions: { sourceType: 'module', globals: { ...globals.browser } },
  },
  {
    files: ['app/src/preload/*', '_outils/app/recherche-pont.js', '_outils/app/secours.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    files: pagesOutils,
    languageOptions: { sourceType: 'script', globals: { ...globals.browser, ...globals.commonjs } },
  },
  ...tseslint.configs.recommended.map((config) => ({ ...config, files: ['**/*.ts', '**/*.tsx'] })),
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: { sourceType: 'module' },
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { caughtErrors: 'none', ignoreRestSiblings: true }],
    },
  },
  {
    files: ['app/src/renderer/**/*.tsx'],
    plugins: { 'react-hooks': reactHooks },
    rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'warn' },
  },
  {
    // Outils en CommonJS : `import x = require('…')` est la forme typée de require
    files: ['_outils/**/*.ts'],
    rules: {
      '@typescript-eslint/no-require-imports': ['error', { allowAsImport: true }],
      // Pages en prototypes : `var self = this` garde l'objet pour les fonctions de rappel
      '@typescript-eslint/no-this-alias': ['error', { allowedNames: ['self'] }],
    },
  },
  {
    // Tests : les modules encore en JavaScript qu'ils exercent n'ont pas de types (phase B)
    files: ['app/test/**/*.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
];
