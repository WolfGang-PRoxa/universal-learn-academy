// Fenêtres annexes dans la vraie application (2.15.0, passées en React) : choix de la langue au
// premier lancement (focus sur la langue du système, flèches, choix enregistré) et proposition
// de synchronisation automatique (textes, Échap = « Plus tard », « Activer » enregistré).
// Lancement : npm run test:layout (sous Linux sans écran : xvfb-run -a npm run test:layout).

import { afterEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import { _electron } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const electronPath = createRequire(import.meta.url)('electron');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* global document, location -- ces fonctions s'exécutent dans la page */

// Chaque application est arrêtée à la fin de son test : la suivante a besoin du port du
// serveur local
const ouvertes = [];
afterEach(async () => {
  for (const { app, dossier } of ouvertes.splice(0)) {
    // L'application reste en arrière-plan à la fermeture : on la fait quitter (ce qui arrête
    // aussi le serveur local), sinon son processus est tué ; puis on attend sa fin, car elle
    // écrit encore dans le dossier (journal, réglages) pendant qu'on le supprime
    const processus = app.process();
    if (processus && processus.exitCode === null && processus.signalCode === null) {
      const fin = new Promise((resolve) => processus.once('exit', resolve));
      await app.evaluate(({ app: a }) => a.exit(0)).catch(() => {});
      if (!(await Promise.race([fin.then(() => true), sleep(5000)]))) processus.kill('SIGKILL');
      await Promise.race([fin, sleep(5000)]);
    }
    try {
      fs.rmSync(dossier, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    } catch (e) {
      console.warn(`Dossier d'essai laissé : ${dossier} (${e.message})`);
    }
  }
});

/** Lance l'application avec ces paramètres, dans un dossier temporaire. */
async function lancer(parametres, preparer = () => {}) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ula-annexes-'));
  const userData = path.join(dossier, 'userData');
  fs.mkdirSync(userData);
  const donnees = path.join(dossier, 'donnees');
  fs.mkdirSync(donnees);
  preparer(dossier, donnees);
  fs.writeFileSync(
    path.join(userData, 'parametres.json'),
    JSON.stringify({ donnees: { dossier: donnees }, updates: { autoCheck: false }, ...parametres }),
  );
  const app = await _electron.launch({
    executablePath: electronPath,
    args: [root, '--no-sandbox'],
    cwd: root,
    env: { ...process.env, NODE_OPTIONS: '', ULA_USER_DATA: userData, ULA_QUIET_LOG: '1' },
  });
  ouvertes.push({ app, dossier });
  const lire = () => JSON.parse(fs.readFileSync(path.join(userData, 'parametres.json'), 'utf8'));
  return { app, lire, donnees };
}

async function fenetre(app, morceau, delai = 30000) {
  for (let t = 0; t < delai; t += 250) {
    const w = app.windows().find((p) => !p.isClosed() && p.url().includes(morceau));
    if (w) return w;
    await sleep(250);
  }
  throw new Error(`fenêtre ${morceau} introuvable`);
}

describe('choix de la langue au premier lancement', () => {
  test('langue du système proposée, flèches, choix enregistré', async () => {
    const { app, lire } = await lancer({});
    const w = await fenetre(app, '/langue/index.html');
    await w.waitForSelector('.option.proposee');
    const etat = () =>
      w.evaluate(() => ({
        focus: document.activeElement?.getAttribute('lang'),
        proposee: document.querySelector('.proposee')?.getAttribute('lang'),
        titre: document.getElementById('titre')?.textContent,
        aide: document.getElementById('aide')?.textContent,
        lang: document.documentElement.lang,
        options: document.querySelectorAll('.option').length,
      }));
    const debut = await etat();
    assert.equal(debut.options, 2);
    assert.equal(debut.focus, debut.proposee, 'La langue du système doit avoir le focus.');
    assert.ok(debut.aide, 'Aide absente.');
    await w.keyboard.press('ArrowRight');
    const apres = await etat();
    assert.notEqual(apres.focus, debut.focus, 'La flèche doit passer à l’autre langue.');
    assert.equal(apres.lang, apres.focus, 'Le titre suit la langue sélectionnée.');
    assert.match(apres.titre, apres.focus === 'en' ? /Choose/ : /Choisir/);
    const choisie = apres.focus;
    await w.keyboard.press('Enter').catch(() => {});
    for (let t = 0; t < 10000 && lire().langue !== choisie; t += 250) await sleep(250);
    assert.equal(lire().langue, choisie, 'Langue choisie non enregistrée.');
  });
});

let git = true;
try {
  execFileSync('git', ['--version']);
} catch {
  git = false;
}

describe('proposition de synchronisation automatique', { skip: !git && 'git absent' }, () => {
  /** Dossier des données = dépôt Git qui suit un dépôt nu local. */
  const depot = (dossier, donnees) => {
    const nu = path.join(dossier, 'distant.git');
    const g = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd });
    g(dossier, 'init', '-q', '--bare', nu);
    g(donnees, 'init', '-q', '-b', 'main');
    fs.writeFileSync(path.join(donnees, 'lisez-moi.txt'), 'essai\n');
    g(donnees, 'add', '.');
    g(donnees, 'commit', '-qm', 'init');
    g(donnees, 'remote', 'add', 'origin', nu);
    g(donnees, 'push', '-q', '-u', 'origin', 'main');
  };

  test('textes du dépôt, « Activer » focalisé, Échap = plus tard', async () => {
    const { app, lire } = await lancer({ langue: 'fr' }, depot);
    const w = await fenetre(app, '/proposition/index.html');
    await w.waitForFunction(() => !document.getElementById('depot')?.textContent?.startsWith('…'));
    const etat = await w.evaluate(() => ({
      titre: document.title,
      depot: document.getElementById('depot')?.textContent,
      moments: [...document.querySelectorAll('.moments li')].map((li) => li.textContent),
      focus: document.activeElement?.getAttribute('data-choix'),
      boutons: [...document.querySelectorAll('[data-choix]')].map((b) => b.textContent),
    }));
    assert.match(etat.titre, /Synchroniser/);
    assert.match(etat.depot ?? '', /distant\.git \(main\)$/);
    assert.equal(etat.moments.length, 4);
    assert.ok(etat.moments.every(Boolean), 'Moment sans texte.');
    assert.equal(etat.focus, 'activer');
    assert.deepEqual(etat.boutons, ['Non merci', 'Plus tard', 'Activer']);
    await w.keyboard.press('Escape').catch(() => {});
    await sleep(1000);
    assert.ok(w.isClosed(), 'Échap doit fermer la proposition.');
    assert.equal(lire().synchro?.auto ?? null, null, '« Plus tard » ne décide rien.');
  });

  test('« Activer » active la synchronisation', async () => {
    const { app, lire } = await lancer({ langue: 'en' }, depot);
    const w = await fenetre(app, '/proposition/index.html');
    await w.waitForFunction(() => document.documentElement.lang === 'en');
    await w.click('[data-choix="activer"]').catch(() => {});
    for (let t = 0; t < 10000 && lire().synchro?.auto !== true; t += 250) await sleep(250);
    assert.equal(lire().synchro?.auto, true);
  });
});

describe('paramétrage guidé', () => {
  test('étapes, profil créé au passage du cursus, échelle enregistrée, Échap', async () => {
    const { app, lire } = await lancer({ langue: 'fr' });
    await fenetre(app, 'http');
    await app.evaluate(() => global.studiesHote.ouvrirGuide());
    const w = await fenetre(app, '/guide/index.html');
    await w.waitForSelector('#etape h1');
    const etape = () => w.evaluate(() => location.hash.slice(1));
    const suivante = async (attendue) => {
      await w.click('#suivant');
      await w.waitForFunction((id) => location.hash === '#' + id, attendue, { timeout: 20000 });
    };
    assert.equal(await etape(), 'bienvenue');
    assert.equal(await w.isHidden('#precedent'), true, 'Pas de retour à la première étape.');
    const liste = await w.$$eval('.bienvenue-liste li', (li) => li.length);
    assert.ok(liste >= 7, `Liste des étapes trop courte (${liste}).`);

    await suivante('langue');
    assert.equal(await w.$$eval('input[name=langue]', (i) => i.length), 2);
    await suivante('profil');
    // Pas encore de profil : un nom à donner, repris à la création
    await w.fill('#etape input.saisie', 'essai');
    await suivante('cursus');
    await w.waitForSelector('input[name=cursus][value=""]');
    await w.check('input[name=cursus][value=""]');
    await suivante('claude');
    await w.click('#precedent');
    await w.waitForFunction(() => location.hash === '#cursus');
    await w.waitForSelector('#etape .etat.ok');

    await suivante('claude');
    await suivante('echelle');
    await w.selectOption('#etape select', '120');
    for (let t = 0; t < 10000 && lire().affichage?.echelle !== 120; t += 250) await sleep(250);
    assert.equal(lire().affichage?.echelle, 120, 'Échelle non enregistrée.');

    // Entrée hors d'un champ : étape suivante, jusqu'au récapitulatif
    for (let i = 0; i < 10 && (await etape()) !== 'fin'; i += 1) {
      const avant = await etape();
      await w.evaluate(() => /** @type {HTMLElement} */ (document.activeElement)?.blur());
      await w.keyboard.press('Enter');
      await w.waitForFunction((id) => location.hash !== '#' + id, avant, { timeout: 20000 });
    }
    assert.equal(await etape(), 'fin');
    const recap = await w.$$eval('.recap li', (li) => li.map((l) => l.textContent));
    assert.ok(
      recap.some((l) => l.includes('essai')),
      `Profil absent du récapitulatif : ${recap.join(' | ')}`,
    );
    assert.ok(recap.some((l) => l.includes('120 %')));

    await w.keyboard.press('Escape').catch(() => {});
    await sleep(1000);
    assert.ok(w.isClosed(), 'Échap doit fermer le guide.');
  });
});

describe('paramètres', () => {
  test('réglages enregistrés, profil créé, redémarrage proposé, sommaire, Échap', async () => {
    const { app, lire } = await lancer({ langue: 'fr' });
    await fenetre(app, 'http');
    await app.evaluate(() => global.studiesHote.ouvrirParametres('profil'));
    const w = await fenetre(app, '/parametres/index.html');
    await w.waitForSelector('#cartes > .carte');
    const attendre = async (lecture, attendu, message) => {
      for (let t = 0; t < 10000 && lecture() !== attendu; t += 250) await sleep(250);
      assert.equal(lecture(), attendu, message);
    };

    // 18 sections ; « IA préférées » cachée tant que deux IA ne sont pas connectées
    const liens = await w.$$eval('#sections a', (a) => a.map((x) => [x.getAttribute('href'), x.hidden]));
    assert.equal(liens.length, 18);
    assert.deepEqual(
      liens.filter(([, cache]) => cache).map(([h]) => h),
      ['#preferees'],
    );
    assert.equal(await w.isHidden('#preferees'), true);

    // Section demandée à l'ouverture : en haut, surlignée
    await w.waitForFunction(() => document.querySelector('#sections a.actif')?.getAttribute('href') === '#profil');

    await w.selectOption('#echelle', '110');
    await attendre(() => lire().affichage?.echelle, 110, 'Échelle non enregistrée.');
    await w.check('input[name=theme][value=dark]');
    await attendre(() => lire().affichage?.theme, 'dark', 'Thème non enregistré.');
    await w.waitForSelector('#notes .note');

    // Profil : aucun au départ, créé depuis la carte (sans cursus exemple)
    await w.waitForSelector('#profil .champs input.saisie');
    await w.fill('#profil .champs input.saisie', 'essai');
    await w.click('#profil .ligne .bouton');
    await w.waitForSelector('#profil input[name=profil][value=essai]', { timeout: 20000 });
    assert.equal(await w.isChecked('#profil input[name=profil][value=essai]'), true);

    // Clé d'API : la zone de la clé s'affiche et le redémarrage est proposé en tête
    await w.check('input[name=claude][value=cle]');
    await attendre(() => lire().claude?.mode, 'cle', 'Mode de connexion non enregistré.');
    await w.waitForSelector('#claude input[type=password]', { state: 'visible' });
    await w.waitForSelector('#cartes > .carte.large .etat.alerte');

    // Fenêtre personnalisée : le cadre des écrans apparaît
    await w.check('input[name=fenetre][value=personnalisee]');
    await w.waitForSelector('#fenetre .cadre-fenetre');
    await attendre(() => lire().fenetre?.mode, 'personnalisee', 'Mode de fenêtre non enregistré.');
    // Au clavier (Alt + Maj + flèche : 50 px plus étroit, dans les limites du bureau) : le champ
    // suit le cadre et la taille est enregistrée
    const largeur = Number(await w.inputValue('#fenetre .grille-4 input >> nth=0'));
    await w.focus('#fenetre .cadre-fenetre');
    await w.keyboard.press('Alt+Shift+ArrowLeft');
    await w.waitForFunction(
      (avant) => Number(document.querySelector('#fenetre .grille-4 input')?.value) < avant,
      largeur,
    );
    const nouvelle = Number(await w.inputValue('#fenetre .grille-4 input >> nth=0'));
    await attendre(() => lire().fenetre?.bornes?.width, nouvelle, 'Largeur de la fenêtre non enregistrée.');

    // Échap pendant un dialogue : seul le dialogue se ferme
    // (« Voir les nouveautés » : le journal de la version, s'il en a)
    await w.click('#mises-a-jour .ligne .bouton.leger');
    await sleep(1000);
    const dialogue = await w.$('dialog[open]');
    if (dialogue) {
      assert.ok(await w.$('dialog[open] .nouveautes-corps'), 'Dialogue des nouveautés vide.');
      await w.keyboard.press('Escape');
      await w.waitForFunction(() => !document.querySelector('dialog[open]'));
      assert.equal(w.isClosed(), false, 'Échap dans un dialogue ne doit pas fermer les paramètres.');
    }
    await w.keyboard.press('Escape').catch(() => {});
    await sleep(1000);
    assert.ok(w.isClosed(), 'Échap doit fermer les paramètres.');
  });
});
