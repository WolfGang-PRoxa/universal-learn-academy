// Outils en TypeScript (phase B, 2.16.0) : le .js livré à côté de chaque .ts
// (scripts/outils-ts.mjs) garde la mise en page et les commentaires de la source, ne touche pas
// aux chaînes, et les sources TypeScript restent hors de l'installeur (scripts/preparer-contenu.mjs).

import { expect, test } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

import { compiler } from '../scripts/outils-ts.mjs';
import { sourceTypeScript } from '../scripts/preparer-contenu.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FICHIER = path.join(RACINE, '_outils', 'app', 'essai.ts');
const OPTIONS = { module: ts.ModuleKind.NodeNext, target: ts.ScriptTarget.ES2022, strict: true };

const SOURCE = `/* En-tête du fichier,
   sur deux lignes. */

import type { Langue } from './hote';
import fs = require('fs');

const page = \`<p>

</p>\`;

/** Une fonction. */
function lire(chemin: string, langue: Langue): string {
  // commentaire gardé
  const texte = fs.readFileSync(chemin, 'utf8');

  return texte + langue + page;
}

export = { lire };
`;

test('le .js garde en-tête, lignes vides et commentaires, sans les types', async () => {
  const js = await compiler(FICHIER, OPTIONS, SOURCE);
  expect(js).toBe(`// Fichier généré depuis essai.ts par app/scripts/outils-ts.mjs (npm run outils-ts) :
// modifier le .ts, jamais ce fichier.
'use strict';
/* En-tête du fichier,
   sur deux lignes. */

const fs = require('fs');

const page = \`<p>

</p>\`;

/** Une fonction. */
function lire(chemin, langue) {
  // commentaire gardé
  const texte = fs.readFileSync(chemin, 'utf8');

  return texte + langue + page;
}

module.exports = { lire };
`);
});

test("le commentaire d'un type retiré disparaît avec lui, pas l'en-tête", async () => {
  const js = await compiler(
    FICHIER,
    OPTIONS,
    '/* En-tête. */\n\n/** Un type. */\ninterface A {\n  a: string;\n}\n\nexport = (a: A) => a.a;\n',
  );
  expect(js).toContain('/* En-tête. */');
  expect(js).not.toContain('Un type');
});

test('un pont sans export ne reçoit pas la marque de module ES', async () => {
  const js = await compiler(
    FICHIER,
    OPTIONS,
    "import electron = require('electron');\n\nelectron.ipcRenderer.send('x');\n",
  );
  expect(js).not.toContain('__esModule');
  expect(js).toContain("const electron = require('electron');");
});

test('un script de page reste un script, et ses commentaires gardent leur retrait', async () => {
  const PAGE = path.join(RACINE, '_outils', 'ula', 'assets', 'essai.ts');
  const js = await compiler(
    PAGE,
    { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, strict: true },
    "(function () {\n  'use strict';\n\n  /* Deux lignes,\n     alignées. */\n  let n: number = 1;\n  n++;\n})();\n",
  );
  expect(js).not.toContain('"use strict"');
  expect(js).toContain('  /* Deux lignes,\n     alignées. */\n  let n = 1;');
});

test("les sources TypeScript n'entrent pas dans l'installeur", () => {
  for (const c of [
    '_outils/app/textes.ts',
    '_outils/app/hote.d.ts',
    '_outils/app/tsconfig.json',
    '_outils/tsconfig.base.json',
  ])
    expect(sourceTypeScript(c), c).toBeTruthy();
  for (const c of ['_outils/app/textes.js', '_outils/quiz/reglages.json', '_outils/charte/assets/cours.js'])
    expect(sourceTypeScript(c), c).toBeNull();
});
