'use strict';
// Ordre des blocs de « Mon cursus » (2.14.1, _outils/ula/lib/espace.js) : présentation
// seulement, gardée dans la fiche du profil ; les dossiers ne bougent pas sur le disque.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const espace = require(path.join(__dirname, '..', '..', '_outils', 'ula', 'lib', 'espace.js'));

function workspace() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ula-block-order-'));
  test.after(() => fs.rmSync(root, { recursive: true, force: true }));
  espace.creerProfil(root, 'romain');
  for (const folder of ['L1', 'L2', 'L3', 'Hop3x']) {
    const course = path.join(root, 'romain', folder, 'cours');
    fs.mkdirSync(course, { recursive: true });
    fs.writeFileSync(
      path.join(course, espace.FICHE_LIEN),
      JSON.stringify({ format: 'ula-lien-1', cours: folder.toLowerCase() }),
    );
  }
  return root;
}

const names = (root) => {
  espace.oublierCache();
  return espace.arbre(root, 'romain').enfants.map((n) => n.nom);
};

test('sans ordre choisi, les blocs restent dans l’ordre alphabétique', () => {
  const root = workspace();
  assert.deepEqual(names(root), ['Hop3x', 'L1', 'L2', 'L3']);
});

test('l’ordre choisi est gardé dans la fiche du profil, les autres dossiers viennent après', () => {
  const root = workspace();
  const order = espace.setBlockOrder(root, 'romain', ['L3', 'L1', 'absent', 'L3']);
  assert.deepEqual(order, ['L3', 'L1']);
  assert.deepEqual(names(root), ['L3', 'L1', 'Hop3x', 'L2']);
  const fiche = JSON.parse(fs.readFileSync(path.join(root, 'romain', espace.FICHE_PROFIL), 'utf8'));
  assert.deepEqual(fiche.blockOrder, ['L3', 'L1']);
  assert.equal(fiche.nom, 'romain');
  // Rien n'a bougé sur le disque
  assert.ok(fs.existsSync(path.join(root, 'romain', 'L3', 'cours', espace.FICHE_LIEN)));
});

test('un dossier renommé garde sa place', () => {
  const root = workspace();
  espace.setBlockOrder(root, 'romain', ['L2', 'L1']);
  espace.renommer(root, 'romain', 'romain/L2', 'Licence 2');
  assert.deepEqual(names(root).slice(0, 2), ['Licence 2', 'L1']);
});

test('une liste vide efface l’ordre choisi', () => {
  const root = workspace();
  espace.setBlockOrder(root, 'romain', ['L2']);
  espace.setBlockOrder(root, 'romain', []);
  const fiche = JSON.parse(fs.readFileSync(path.join(root, 'romain', espace.FICHE_PROFIL), 'utf8'));
  assert.equal(fiche.blockOrder, undefined);
  assert.deepEqual(names(root), ['Hop3x', 'L1', 'L2', 'L3']);
});
