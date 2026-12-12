'use strict';
// Journal de l'application (src/log-core.js, standard « Erreurs et logs », 2.14.0) :
// lignes, masquage des secrets, rotation sur 3 fichiers, dernières lignes.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createLogFile, describe: describeValue, formatLine, redact } = require('../src/log-core.js');

test('ligne : date, niveau, version et partie de l’application', () => {
  const line = formatLine({
    date: new Date(2026, 11, 12, 14, 5, 9),
    level: 'ERROR',
    version: '2.14.0',
    scope: 'server',
    message: 'serveur arrêté',
  });
  assert.equal(line, '2026-12-12 14:05:09 ERROR v2.14.0 [server] serveur arrêté\n');
});

test('une erreur sur plusieurs lignes reste rattachée à son entrée', () => {
  const line = formatLine({ date: new Date(2026, 0, 2, 3, 4, 5), level: 'WARN', version: '1.0.0', message: 'a\nb' });
  assert.equal(line, '2026-01-02 03:04:05 WARN  v1.0.0 a\n    b\n');
});

test('une erreur garde sa pile', () => {
  assert.match(describeValue(new Error('boom')), /^Error: boom\n\s+at /);
});

test('masque les jetons GitHub, clés d’API, JWT et valeurs chiffrées', () => {
  const text = redact(
    'ghp_abcdefghijklmnopqrstuvwxyz0123 github_pat_11ABCDEFG0123456789_abcdefghij ' +
      'sk-ant-api03-abcdefghijklmnop sk-proj-abcdefghijklmnopqrstuv AIzaSyAbcdefghijklmnopqrstuvwx ' +
      'eyJhbGciOi.eyJzdWIiOiIx.c2lnbmF0dXJl enc:QUJDREVGR0hJSktMTU5PUA==',
  );
  assert.equal(text, 'ghp_*** github_pat_*** sk-ant-*** sk-*** AIza*** eyJ*** enc:***');
});

test('masque les en-têtes, les identifiants d’une adresse et les paramètres sensibles', () => {
  assert.equal(redact('Authorization: Bearer abc.def.ghi'), 'Authorization: ***');
  assert.equal(redact('x-api-key: abcdef123456'), 'x-api-key: ***');
  assert.equal(
    redact('git push https://x-access-token:gho_abc@github.com/WolfGang-PRoxa/ula.git'),
    'git push https://***@github.com/WolfGang-PRoxa/ula.git',
  );
  assert.equal(
    redact('https://exemple.test/rappel?code=123abc&lang=fr'),
    'https://exemple.test/rappel?code=***&lang=fr',
  );
});

test('masque les champs sensibles d’un objet', () => {
  assert.equal(redact(`{ jeton: 'abc', login: 'romain', cle: "k" }`), `{ jeton: '***', login: 'romain', cle: "***" }`);
});

test('remplace le dossier personnel, quelle que soit la casse ou la barre', () => {
  const home = 'C:\\Users\\Jean';
  assert.equal(
    redact('C:\\Users\\Jean\\AppData\\Roaming et c:/users/jean/Desktop', { home }),
    '%USERPROFILE%\\AppData\\Roaming et %USERPROFILE%/Desktop',
  );
});

test('un texte ordinaire reste intact', () => {
  const text = 'Enregistrement impossible : EPERM, fichier verrouillé (version 12)';
  assert.equal(redact(text), text);
});

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ula-log-'));

test('écrit dans logs/universal-learn-academy.log en créant le dossier', () => {
  const dir = path.join(tmp(), 'logs');
  const log = createLogFile({ dir });
  assert.equal(log.write('une ligne\n'), true);
  assert.equal(fs.readFileSync(path.join(dir, 'universal-learn-academy.log'), 'utf8'), 'une ligne\n');
});

test('rotation : 3 fichiers au plus, le plus ancien est supprimé', () => {
  const dir = tmp();
  const log = createLogFile({ dir, maxBytes: 20 });
  for (let index = 1; index <= 6; index++) log.write(`ligne ${index} ......\n`); // 15 octets chacune
  assert.deepEqual(fs.readdirSync(dir).sort(), [
    'universal-learn-academy.1.log',
    'universal-learn-academy.2.log',
    'universal-learn-academy.log',
  ]);
  assert.equal(fs.readFileSync(path.join(dir, 'universal-learn-academy.log'), 'utf8'), 'ligne 6 ......\n');
  assert.equal(fs.readFileSync(path.join(dir, 'universal-learn-academy.2.log'), 'utf8'), 'ligne 4 ......\n');
});

test('dernières lignes, complétées par le fichier précédent', () => {
  const dir = tmp();
  const log = createLogFile({ dir, maxBytes: 16 });
  for (let index = 1; index <= 5; index++) log.write(`ligne ${index}\n`); // 8 octets : 2 par fichier
  assert.deepEqual(log.tail(3), ['ligne 3', 'ligne 4', 'ligne 5']);
  assert.deepEqual(log.tail(50), ['ligne 1', 'ligne 2', 'ligne 3', 'ligne 4', 'ligne 5']);
});
