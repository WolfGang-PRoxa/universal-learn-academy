// Textes de l'hôte (src/shared/i18n) : TypeScript vérifie que l'anglais a les mêmes clés que le
// français ; ici, les mêmes {variables}, et toute clé écrite dans le code d'app/src (fichiers
// encore en JavaScript compris) existe. Repris de scripts/check.mjs (2.15.0).

import { expect, test } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { DICTIONNAIRES } from '../src/main/i18n';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const variables = (texte: string) => [...texte.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

test('mêmes variables en français et en anglais', () => {
  const differences = Object.entries(DICTIONNAIRES.fr)
    .filter(
      ([cle, texte]) =>
        variables(texte).join() !== variables(DICTIONNAIRES.en[cle as keyof typeof DICTIONNAIRES.en]).join(),
    )
    .map(([cle]) => cle);
  expect(differences).toEqual([]);
});

test('toute clé utilisée dans le code existe', () => {
  const fichiers: string[] = [];
  (function parcourir(d: string) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const c = path.join(d, e.name);
      if (e.isDirectory()) {
        if (e.name !== 'i18n') parcourir(c);
      } else if (/\.(c?js|tsx?)$/.test(e.name)) fichiers.push(c);
    }
  })(SRC);
  const utilisees = new Set<string>();
  for (const f of fichiers) {
    const x = fs.readFileSync(f, 'utf8');
    for (const m of x.matchAll(/["'`]((?:commun|p|g|d|l|m|s|c|r|u)\.[A-Za-z0-9]+(?:\.[A-Za-z0-9]+)*)["'`]/g))
      utilisees.add(m[1]);
    for (const m of x.matchAll(/\btn\(\s*["']([\w.]+)["']/g)) {
      utilisees.delete(m[1]);
      utilisees.add(m[1] + '.un');
      utilisees.add(m[1] + '.plusieurs');
    }
  }
  expect([...utilisees].filter((k) => !(k in DICTIONNAIRES.fr))).toEqual([]);
});
