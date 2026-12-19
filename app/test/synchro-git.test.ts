// Synchronisation Git (src/main/synchro-git, 2.5.0). Repris de scripts/check.mjs (2.15.0).
// Deux clones d'un même dépôt distant : la progression part seule, les ateliers d'un TD
// modifié sur les deux postes sont fusionnés, le travail en cours est préservé, un conflit
// hors progression arrête la fusion (mode « progression ») ou garde les deux versions
// (mode « tout »), une opération Git en cours ou un dépôt injoignable sont signalés.

import { onTestFinished, test } from 'vitest';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import * as sg from '../src/main/synchro-git';

const git = await sg.versionGit();

test.skipIf(!git)(
  'deux clones d’un même dépôt : progression, fusion, conflits, erreurs',
  async () => {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'ula-synchro-'));
    onTestFinished(() => fs.rmSync(t, { recursive: true, force: true }));

    const g = (cwd, ...a) => execFileSync('git', a, { cwd, stdio: 'pipe' }).toString();
    const w = (r, c, x) => {
      const f = path.join(r, ...c.split('/'));
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, typeof x === 'string' ? x : JSON.stringify(x, null, 2));
    };
    // Fins de ligne ramenées à \n : Git for Windows (core.autocrlf=true) réécrit en \r\n les fichiers qu'il remet en place
    const lis = (r, c) => {
      try {
        return fs.readFileSync(path.join(r, ...c.split('/')), 'utf8').replace(/\r\n/g, '\n');
      } catch {
        return null;
      }
    };
    const td = (q1, q2) => ({
      format: 'studies-atelier/travail-1',
      ateliers: { q1: { v: q1[0], maj: q1[1] }, q2: { v: q2[0], maj: q2[1] } },
      maj: q1[1] > q2[1] ? q1[1] : q2[1],
    });
    const TD = 'moi/L3/BDD/td_results/td1.json';
    const A = path.join(t, 'A'),
      B = path.join(t, 'B');
    g(t, 'init', '-q', '--bare', '--initial-branch=main', 'distant.git');
    g(t, 'clone', '-q', 'distant.git', 'A');
    for (const [k, v] of [
      ['user.name', 'Essai'],
      ['user.email', 'essai@example.org'],
    ])
      g(A, 'config', k, v);
    g(A, 'checkout', '-q', '-B', 'main');
    w(A, '_outils/app/principal.js', '');
    w(A, 'explore/x/ula-cours.json', '{}');
    w(A, TD, td(['a0', '2026-11-16T10:00:00Z'], ['b0', '2026-11-16T10:00:00Z']));
    w(A, 'moi/TODO.md', 'v0\n');
    g(A, 'add', '-A');
    g(A, 'commit', '-qm', 'départ');
    g(A, 'push', '-q', '-u', 'origin', 'main');
    g(t, 'clone', '-q', 'distant.git', 'B');
    for (const [k, v] of [
      ['user.name', 'Essai'],
      ['user.email', 'essai@example.org'],
    ])
      g(B, 'config', k, v);

    w(A, TD, td(['a1', '2026-11-16T11:00:00Z'], ['b0', '2026-11-16T10:00:00Z']));
    w(A, 'moi/L3/BDD/quiz_results/qz/t1.json', { id: 't1', enregistre: '2026-11-16T11:00:00Z' });
    w(A, 'moi/TODO.md', 'travail en cours A\n');
    w(A, 'explore/x/nouveau.html', '');
    let r = await sg.cycle(A, { poste: 'PC-A' });
    assert.ok(
      r.etat === 'synchronise' && r.commits === 1 && r.envoyes === 1,
      `Synchro : progression non envoyée (${JSON.stringify(r)}).`,
    );
    const restant = g(A, 'status', '--porcelain').split('\n').filter(Boolean).sort().join('|');
    assert.ok(
      restant === ' M moi/TODO.md|?? explore/x/nouveau.html',
      `Synchro : fichier hors progression committé (${restant}).`,
    );

    w(B, TD, td(['a0', '2026-11-16T10:00:00Z'], ['b2', '2026-11-16T12:00:00Z']));
    w(B, 'moi/TODO.md', 'travail en cours B\n');
    r = await sg.cycle(B, { poste: 'PC-B' });
    const fusion = JSON.parse(lis(B, TD) || '{}').ateliers || {};
    assert.ok(
      r.etat === 'synchronise' && r.conflits.length === 1 && fusion.q1?.v === 'a1' && fusion.q2?.v === 'b2',
      `Synchro : ateliers mal fusionnés (${JSON.stringify(r.conflits)}, ${JSON.stringify(fusion)}).`,
    );
    assert.ok(
      lis(B, 'moi/TODO.md') === 'travail en cours B\n' && lis(B, 'moi/L3/BDD/quiz_results/qz/t1.json'),
      'Synchro : travail en cours perdu ou tentative non reçue.',
    );
    r = await sg.cycle(A, { poste: 'PC-A' });
    assert.ok(
      r.recus.includes(TD) && JSON.parse(lis(A, TD) || '{}').ateliers.q2.v === 'b2',
      'Synchro : fusion non reçue par l’autre poste.',
    );

    g(A, 'commit', '-qam', 'TODO A');
    g(B, 'commit', '-qam', 'TODO B');
    await sg.cycle(A, {});
    r = await sg.cycle(B, {});
    assert.ok(
      r.etat === 'manuel' && !fs.existsSync(path.join(B, '.git', 'MERGE_HEAD')),
      `Synchro : conflit hors progression non arrêté (${r.etat}).`,
    );
    r = await sg.cycle(B, { mode: 'tout' });
    const copie = r.conflits[0] && r.conflits[0].copie;
    assert.ok(
      r.etat === 'synchronise' &&
        copie &&
        lis(B, copie) === 'travail en cours A\n' &&
        lis(B, 'moi/TODO.md') === 'travail en cours B\n',
      `Synchro : conflit sans copie des deux versions (${JSON.stringify(r.conflits)}).`,
    );
    assert.ok((await sg.cycle(B, {})).etat === 'a-jour', 'Synchro : dépôt à jour mal reconnu.');

    fs.writeFileSync(path.join(B, '.git', 'index.lock'), '');
    assert.ok((await sg.cycle(B, {})).etat === 'bloque', 'Synchro : opération Git en cours ignorée.');
    fs.rmSync(path.join(B, '.git', 'index.lock'));
    g(B, 'remote', 'set-url', 'origin', path.join(t, 'absent.git'));
    assert.ok(
      ['hors-ligne', 'erreur'].includes((await sg.cycle(B, {})).etat),
      'Synchro : dépôt injoignable non signalé.',
    );
    assert.ok(
      (await sg.cycle(path.join(t, 'distant.git'), {})).etat === 'indisponible',
      'Synchro : dossier sans dépôt suivi non reconnu.',
    );

    assert.ok(
      sg.dansPerimetre('moi/L1/Algo/quiz_results/q/1.json', 'progression') &&
        !sg.dansPerimetre('moi/L1/Algo/TP/main.c', 'progression') &&
        !sg.dansPerimetre('explore/a/td_results/x.json', 'tout') &&
        sg.dansPerimetre('moi/TP/main.c', 'tout') &&
        !sg.dansPerimetre('moi/x.json.tmp', 'tout'),
      'Synchro : périmètre incorrect.',
    );
    assert.ok(
      sg.adresseSure('https://ghu_secret@github.com/a/b.git') === 'https://github.com/a/b.git',
      'Synchro : identifiants de l’adresse du dépôt affichés.',
    );
  },
  60_000,
);
