'use strict';
// Nouveautés après une mise à jour (2.14.1, src/whats-new.js) : sections du journal des
// modifications publiées entre la version lancée la dernière fois et la version installée.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { compareVersions, parseChangelog, notesBetween } = require('../src/whats-new');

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
    const texte = fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
    assert.ok(parseChangelog(texte).length > 5, f);
  }
});
