// Mises à jour des cours installés sans nouvelle version de l'application
// (_outils/ula/serveur/extension.js) : le serveur relit le catalogue et retélécharge
// en arrière-plan les cours dont la version a changé, sans toucher à l'espace des profils.

import { test, onTestFinished } from 'vitest';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ICI = path.dirname(fileURLToPath(import.meta.url));
// Modules CommonJS (src/main, _outils) chargés par Node, comme dans l'application
const require = createRequire(import.meta.url);

const OUTILS = path.join(ICI, '..', '..', '_outils');
const zip = require(path.join(OUTILS, 'ula', 'lib', 'zip.js'));

function bac() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ula-maj-'));
  onTestFinished(() => fs.rmSync(d, { recursive: true, force: true }));
  return d;
}

function ecrire(f, contenu) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, contenu);
}

// Catalogue local (ULA_CATALOGUE) : un cours « anglais » en version 2
function publier(dossier) {
  const fiche = JSON.stringify({ id: 'anglais', titre: 'Anglais', domaine: 'langues' });
  const archive = path.join(dossier, 'anglais.zip');
  zip.ecrire(archive, [
    { nom: 'ula-cours.json', donnees: Buffer.from(fiche) },
    { nom: 'index.html', donnees: Buffer.from('<h1>Leçon 8</h1>') },
  ]);
  const octets = fs.readFileSync(archive);
  ecrire(
    path.join(dossier, 'catalogue.json'),
    JSON.stringify({
      format: 'ula-catalogue-1',
      genere: new Date().toISOString(),
      cours: [
        {
          id: 'anglais',
          domaine: 'langues',
          titre: 'Anglais',
          version: 'v2',
          taille: octets.length,
          fichiers: 2,
          empreinte: crypto.createHash('sha256').update(octets).digest('hex'),
          archive: 'anglais.zip',
        },
      ],
    }),
  );
}

// Appel d'une route de l'extension, comme le fait le serveur
async function appeler(ext, racine, methode, route) {
  let reponse: any = null;
  const outils = {
    chemins: { RACINE: racine },
    lireCorps: async () => ({}),
    envoyerJson: (_res, code, x) => {
      reponse = { code, x };
    },
    erreur: (_res, code, message) => {
      reponse = { code, x: { erreur: message } };
    },
  };
  await ext.api(route, { method: methode, url: '/api/ula/' + route }, {}, outils);
  return reponse;
}

test('un cours installé dont la version a changé est mis à jour en arrière-plan', async () => {
  const d = bac();
  const racine = path.join(d, 'donnees');
  const cat = path.join(d, 'catalogue');
  publier(cat);
  const cours = path.join(racine, 'explore', 'langues', 'anglais');
  ecrire(path.join(cours, 'ula-cours.json'), JSON.stringify({ id: 'anglais', titre: 'Anglais' }));
  ecrire(path.join(cours, 'index.html'), '<h1>Leçon 6</h1>');
  ecrire(path.join(cours, '.ula-version.json'), JSON.stringify({ version: 'v1' }));
  ecrire(path.join(racine, 'alice', 'L3', 'Anglais', 'progression.json'), '{"fait":3}');

  process.env.ULA_CATALOGUE = cat;
  onTestFinished(() => {
    delete process.env.ULA_CATALOGUE;
  });
  const ext = require(path.join(OUTILS, 'ula', 'serveur', 'extension.js'));
  assert.equal(typeof ext.demarrer, 'function');

  const r = await appeler(ext, racine, 'POST', 'catalogue/verifier');
  assert.equal(r.code, 200);
  assert.deepEqual(r.x.verification.maj, ['anglais']);
  assert.equal(r.x.motif, 'maj');

  let t = r.x;
  for (let i = 0; i < 100 && t.actif; i++) {
    await new Promise((ok) => setTimeout(ok, 20));
    t = (await appeler(ext, racine, 'GET', 'catalogue/travail')).x;
  }
  assert.equal(t.actif, false);
  assert.deepEqual(t.erreurs, []);
  assert.deepEqual(
    t.misAJour.map((c) => c.titre),
    ['Anglais'],
  );
  assert.equal(fs.readFileSync(path.join(cours, 'index.html'), 'utf8'), '<h1>Leçon 8</h1>');
  assert.equal(JSON.parse(fs.readFileSync(path.join(cours, '.ula-version.json'), 'utf8')).version, 'v2');
  assert.equal(
    fs.readFileSync(path.join(racine, 'alice', 'L3', 'Anglais', 'progression.json'), 'utf8'),
    '{"fait":3}',
    "le travail de l'utilisateur ne bouge pas",
  );

  // À jour : la vérification suivante ne relance rien
  const r2 = await appeler(ext, racine, 'POST', 'catalogue/verifier');
  assert.deepEqual(r2.x.verification.maj, []);
  assert.equal(r2.x.actif, false);
});
