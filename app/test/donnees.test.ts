// Copie locale des outils (src/main/donnees, 2.0.0) : mise à jour depuis les outils livrés,
// fichiers modifiés par l'utilisateur préservés ; dépôt renommé « ula » retrouvé. Repris de
// scripts/check.mjs (2.15.0).

import { onTestFinished, test } from 'vitest';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as donnees from '../src/main/donnees';

const sha = (x: string) => crypto.createHash('sha256').update(x).digest('hex');

function dossierTemporaire() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ula-donnees-'));
  onTestFinished(() => fs.rmSync(d, { recursive: true, force: true }));
  return d;
}

test('copie locale des outils : mise à jour, nouveaux et anciens outils, fichiers modifiés gardés', async () => {
  const temp = dossierTemporaire();

  const livre = path.join(temp, 'livre');
  const local = path.join(temp, 'local-outils');
  const livrer = (fichiers: Record<string, string>, version: string) => {
    fs.rmSync(livre, { recursive: true, force: true });
    const manifeste = { version, commit: 'x', cree: '', fichiers: {} as Record<string, unknown> };
    for (const [c, contenu] of Object.entries(fichiers)) {
      const f = path.join(livre, ...c.split('/'));
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, contenu);
      manifeste.fichiers[c] = { taille: contenu.length, empreinte: sha(contenu) };
    }
    fs.writeFileSync(path.join(livre, donnees.MANIFESTE), JSON.stringify(manifeste));
  };
  const lire = (c) => {
    try {
      return fs.readFileSync(path.join(local, ...c.split('/')), 'utf8');
    } catch {
      return null;
    }
  };
  const ecrire = (c, t) => {
    const f = path.join(local, ...c.split('/'));
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, t);
  };

  livrer(
    { '_outils/quiz/serveur/serveur.js': 'v1', '_outils/quiz/reglages.exemple.json': 'v1', '_outils/vieux.js': 'v1' },
    'v1',
  );
  let r = donnees.synchroniser(livre, local);
  assert.ok(
    r.copies === 3 && lire('_outils/quiz/serveur/serveur.js') === 'v1',
    'Première copie des outils incomplète.',
  );
  assert.ok(donnees.synchroniser(livre, local).aJour, 'Copie à jour recopiée inutilement.');
  ecrire('_outils/quiz/reglages.json', 'réglages de l’utilisateur');
  await new Promise((res) => setTimeout(res, 20));
  ecrire('_outils/quiz/reglages.exemple.json', 'modifié');
  livrer(
    { '_outils/quiz/serveur/serveur.js': 'v2', '_outils/quiz/reglages.exemple.json': 'v2', '_outils/nouveau.js': 'v2' },
    'v2',
  );
  r = donnees.synchroniser(livre, local);
  assert.ok(lire('_outils/quiz/serveur/serveur.js') === 'v2', 'Outil livré non mis à jour.');
  assert.ok(lire('_outils/nouveau.js') === 'v2', 'Nouvel outil non copié.');
  assert.ok(lire('_outils/vieux.js') === null, 'Outil retiré non supprimé.');
  assert.ok(
    lire('_outils/quiz/reglages.exemple.json') === 'modifié' &&
      r.conserves.includes('_outils/quiz/reglages.exemple.json'),
    'Fichier modifié par l’utilisateur écrasé.',
  );
  assert.ok(lire('_outils/quiz/reglages.json') === 'réglages de l’utilisateur', 'Réglages de l’utilisateur touchés.');
});

test('installation de Studies 1.x en « dossier studies » : le dépôt renommé « ula » est retrouvé', () => {
  const temp = dossierTemporaire();

  const prog = path.join(temp, 'Prog');
  for (const f of [
    '_outils/app/principal.js',
    '_outils/quiz/serveur/serveur.js',
    'explore/informatique/x/ula-cours.json',
  ]) {
    const abs = path.join(prog, 'ula', ...f.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, '');
  }
  const r = donnees.resoudre({
    cours: { mode: 'dossier', dossier: path.join(prog, 'studies') },
    donnees: { dossier: '' },
  });
  assert.ok(
    r.racine === path.join(prog, 'ula') && r.mode === 'depot',
    `Dépôt renommé non retrouvé : ${JSON.stringify(r)}`,
  );
});
