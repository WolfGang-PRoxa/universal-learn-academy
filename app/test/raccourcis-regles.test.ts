// Règles des raccourcis (src/main/raccourcis-regles, 2.4.0) : noms, état d'un raccourci existant,
// action prévue, .desktop de Linux écrit puis relu. Repris de scripts/check.mjs (2.15.0).

import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as sc from '../src/main/raccourcis-regles';

test('Windows et Linux : noms, états, actions, .desktop', () => {
  assert.ok(
    sc.fichierRaccourci('win32') === 'Universal Learn Academy.lnk' &&
      sc.fichierRaccourci('linux') === 'universal-learn-academy.desktop',
    'Nom des raccourcis inattendu.',
  );
  const appli = { target: 'C:\\Users\\r\\AppData\\Local\\Programs\\studies\\Universal Learn Academy.exe', args: '' };
  const classer = (primary, extra = {}) => sc.classer({ primary, ...extra }, appli, 'win32');
  assert.ok(classer(null) === 'missing', 'Raccourci absent mal détecté.');
  assert.ok(classer(null, { others: ['Mes cours.lnk'] }) === 'other-name', 'Raccourci sous un autre nom non détecté.');
  assert.ok(
    classer({ target: appli.target.toUpperCase().replace(/\\/g, '/') }) === 'ok',
    'Raccourci valide non reconnu (casse, séparateurs).',
  );
  assert.ok(
    classer({ target: 'D:\\Ancien\\Universal Learn Academy.exe' }, { primaryTargetExists: false }) === 'broken',
    'Raccourci cassé non détecté.',
  );
  assert.ok(
    classer({ target: 'C:\\Windows\\notepad.exe' }) === 'foreign',
    'Raccourci vers un autre programme non détecté.',
  );
  assert.ok(classer({ error: 'illisible' }) === 'foreign', 'Fichier illisible non signalé.');
  assert.ok(
    (['missing', 'outdated', 'broken', 'foreign', 'ok'] as const).map((e) => sc.actionPrevue(e)).join() ===
      'create,repair,repair,replace,none',
    'Actions prévues incorrectes.',
  );
  assert.ok(!sc.supprimable('foreign') && sc.supprimable('broken'), 'Règle de suppression incorrecte.');

  // Linux : .desktop écrit puis relu, AppImage d'une autre version reconnue comme copie
  const image = '/home/r/Applications/Universal-Learn-Academy-2.1.0.AppImage';
  const texte = sc.ecrireDesktop({
    target: image,
    args: '',
    icon: '/home/r/.local/share/icons/universal-learn-academy.png',
    description: 'Cours',
  });
  const relu = sc.lireDesktop(texte);
  assert.ok(relu.target === image && relu.args === '', `.desktop relu incorrectement : ${JSON.stringify(relu)}`);
  assert.ok(
    sc.classer({ primary: relu }, { target: image, args: '' }, 'linux') === 'ok',
    '.desktop valide non reconnu.',
  );
  assert.ok(
    sc.classer(
      { primary: { target: '/home/r/Universal-Learn-Academy-2.0.0.AppImage' } },
      { target: image },
      'linux',
    ) === 'outdated',
    'Ancienne AppImage non reconnue.',
  );
  const espaces = sc.lireDesktop(
    sc.ecrireDesktop({ target: '/home/r/Mes apps/ULA.AppImage', args: '', icon: 'x', description: 'x' }),
  );
  assert.ok(espaces.target === '/home/r/Mes apps/ULA.AppImage', 'Chemin avec espaces mal relu dans le .desktop.');
  assert.ok(sc.lireDesktop('pas un raccourci').error, 'Fichier .desktop invalide non signalé.');
});
