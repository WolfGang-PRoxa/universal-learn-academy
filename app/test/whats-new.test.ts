// Nouveautés après une mise à jour (2.14.1, src/whats-new.js) : sections du journal des
// modifications publiées entre la version lancée la dernière fois et la version installée.

import { test } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareVersions, parseChangelog, notesBetween } from '../src/main/whats-new';

const ICI = path.dirname(fileURLToPath(import.meta.url));

const JOURNAL = `# Journal

## [Unreleased]

- pas encore publié

## [2.14.1] - 2026-12-13

### Ajouts

- Défilement fluide

## [2.14.0] - 2026-12-12

- Thème

## [2.13.0] - 2026-12-07

- Atelier
`;

test('compareVersions compare chaque nombre', () => {
  assert.ok(compareVersions('2.10.0', '2.9.9') > 0);
  assert.equal(compareVersions('2.14.1', '2.14.1'), 0);
  assert.ok(compareVersions('1.0.0', '1.0.1') < 0);
});

test('les sections publiées sont lues, sans [Unreleased]', () => {
  const s = parseChangelog(JOURNAL);
  assert.deepEqual(
    s.map((x) => x.version),
    ['2.14.1', '2.14.0', '2.13.0'],
  );
  assert.equal(s[0].date, '2026-12-13');
  assert.match(s[0].body, /Défilement fluide/);
  assert.doesNotMatch(s[0].body, /pas encore publié/);
});

test('les nouveautés vont de la version précédente (exclue) à la version installée', () => {
  assert.deepEqual(
    notesBetween(JOURNAL, '2.13.0', '2.14.1').map((x) => x.version),
    ['2.14.1', '2.14.0'],
  );
  assert.deepEqual(
    notesBetween(JOURNAL, null, '2.14.0').map((x) => x.version),
    ['2.14.0', '2.13.0'],
  );
});

test('les deux journaux du dépôt se lisent', () => {
  for (const f of ['CHANGELOG.md', 'CHANGELOG.fr.md']) {
    const texte = fs.readFileSync(path.join(ICI, '..', '..', f), 'utf8');
    assert.ok(parseChangelog(texte).length > 5, f);
  }
});
