// Thème « Selon Windows / Clair / Sombre » dans la vraie application (2.17.0) : le réglage
// s'applique à toutes les pages (prefers-color-scheme) et au fond des fenêtres, sans relancer ;
// le bouton de la barre des cours bascule entre clair et sombre, un appui long revient à
// « selon le système » (indiqué dans l'infobulle), et il change le même réglage que les
// paramètres ; une page ouverte ensuite connaît le choix.
// Lancement : npm run test:layout (sous Linux sans écran : xvfb-run -a npm run test:layout).
// Le système d'essai est en clair : « selon le système » donne donc le thème clair.

import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import { _electron } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const electronPath = createRequire(import.meta.url)('electron');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Fond des pages (fond-fenetre.ts, --fond de la charte). */
const FOND = { light: '#FAFAF8', dark: '#131417' };

/* global document, getComputedStyle, matchMedia -- ces fonctions s'exécutent dans la page */

describe('thème Selon Windows / Clair / Sombre', { timeout: 180_000 }, () => {
  let app;
  let dossier;
  let lire;
  let accueil;

  async function page(predicat) {
    for (let i = 0; i < 120; i += 1) {
      const trouvee = app.windows().find((w) => !w.isClosed() && predicat(w.url()));
      if (trouvee) return trouvee;
      await sleep(500);
    }
    throw new Error('fenêtre introuvable');
  }

  /** État du thème vu par l'hôte : réglage, source de nativeTheme, fond de la fenêtre des cours. */
  const hote = () =>
    app.evaluate(({ BrowserWindow, nativeTheme }) => {
      const f = BrowserWindow.getAllWindows().find((w) => !w.isDestroyed() && !w.studiesAnnexe && w.isVisible());
      return { source: nativeTheme.themeSource, fond: f ? f.getBackgroundColor().toUpperCase() : null };
    });

  /** État du thème vu par une page de la charte : apparence, choix, textes du bouton. */
  const etatPage = (p) =>
    p.evaluate(() => {
      const bouton = document.querySelector('.bouton-theme');
      return {
        sombre: matchMedia('(prefers-color-scheme: dark)').matches,
        force: document.documentElement.dataset.theme || null,
        choix: document.documentElement.dataset.choixTheme || null,
        fond: getComputedStyle(document.body).backgroundColor,
        titre: bouton ? bouton.getAttribute('aria-label') : null,
        astuce: bouton ? bouton.dataset.infobulleAstuce || null : null,
      };
    });

  /** Attend que le réglage enregistré, la source de nativeTheme et la page aient suivi. */
  async function attendre(theme, choix) {
    for (let t = 0; t < 10000; t += 250) {
      const h = await hote();
      const e = await etatPage(accueil);
      if (lire().affichage?.theme === theme && h.source === theme && e.choix === choix && !e.force) return;
      await sleep(250);
    }
  }

  /** Clic sur le bouton de thème : bascule entre clair et sombre. */
  async function cliquer() {
    await accueil.waitForFunction(() => !document.documentElement.classList.contains('bascule-theme'));
    await accueil.click('.bouton-theme');
  }
  /** Appui long sur le bouton de thème : selon le système. */
  async function appuiLong() {
    // Pendant la bascule en cercle (View Transitions), les clics vont à l'animation
    await accueil.waitForFunction(() => !document.documentElement.classList.contains('bascule-theme'));
    const r = await accueil.locator('.bouton-theme').boundingBox();
    await accueil.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await accueil.mouse.down();
    await sleep(700);
    await accueil.mouse.up();
  }

  before(async () => {
    dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ula-theme-'));
    fs.writeFileSync(
      path.join(dossier, 'parametres.json'),
      JSON.stringify({ langue: 'fr', updates: { autoCheck: false }, affichage: { theme: 'system' } }),
    );
    lire = () => JSON.parse(fs.readFileSync(path.join(dossier, 'parametres.json'), 'utf8'));
    app = await _electron.launch({
      executablePath: electronPath,
      args: [root, '--no-sandbox'],
      cwd: root,
      // Sans émulation : prefers-color-scheme vient de nativeTheme, comme chez l'utilisateur
      colorScheme: null,
      env: { ...process.env, NODE_OPTIONS: '', ULA_USER_DATA: dossier, ULA_QUIET_LOG: '1' },
    });
    accueil = await page((url) => url.startsWith('http'));
    await accueil.waitForLoadState('load');
    await accueil.waitForSelector('.bouton-theme');
  });

  after(async () => {
    // L'application reste en arrière-plan à la fermeture de sa fenêtre : arrêt direct
    const child = app?.process();
    if (child && child.exitCode === null) {
      const exited = new Promise((resolve) => child.once('exit', resolve));
      child.kill();
      await Promise.race([exited, sleep(5000)]);
    }
    if (dossier) fs.rmSync(dossier, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });

  test('selon le système au départ : page claire, infobulle à ce choix', async () => {
    const h = await hote();
    assert.equal(h.source, 'system');
    assert.equal(h.fond, FOND.light);
    const e = await etatPage(accueil);
    assert.equal(e.sombre, false);
    assert.equal(e.choix, 'systeme');
    assert.equal(e.force, null);
    assert.equal(e.titre, 'Passer en thème sombre');
    assert.match(e.astuce, /^Thème actuel : selon (le système|Windows)$/);
  });

  test('un clic passe en sombre : réglage, toutes les pages et fond de la fenêtre', async () => {
    await cliquer();
    await attendre('dark', 'sombre');
    assert.equal(lire().affichage.theme, 'dark');
    const h = await hote();
    assert.equal(h.source, 'dark');
    assert.equal(h.fond, FOND.dark, 'Le fond de la fenêtre doit suivre le thème.');
    const e = await etatPage(accueil);
    assert.equal(e.sombre, true);
    assert.equal(e.force, null, 'Le thème forcé pour l’animation doit être retiré.');
    assert.equal(e.titre, 'Passer en thème clair');
    assert.match(e.astuce, /^Appui long : selon (le système|Windows)$/, 'L’infobulle doit indiquer l’appui long.');
    assert.notEqual(e.fond, 'rgb(250, 250, 248)');
  });

  test('les paramètres montrent le choix fait dans la barre et le changent à leur tour', async () => {
    await app.evaluate(() => global.studiesHote.ouvrirParametres('affichage'));
    const p = await page((url) => url.includes('/parametres/index.html'));
    await p.waitForSelector('input[name=theme]');
    await p.waitForFunction(() => document.querySelector('input[name=theme]:checked')?.value === 'dark');
    assert.equal(await p.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches), true);
    await p.click('input[name=theme][value=light] + span');
    await attendre('light', 'clair');
    const h = await hote();
    assert.equal(h.source, 'light');
    assert.equal(h.fond, FOND.light);
    assert.equal(await p.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches), false);
    const e = await etatPage(accueil);
    assert.equal(e.choix, 'clair', 'La page derrière les paramètres doit connaître le nouveau choix.');
    assert.equal(e.titre, 'Passer en thème sombre');
    await p.keyboard.press('Escape');
    await sleep(600);
  });

  test('un appui long revient à « selon le système »', async () => {
    await cliquer();
    await attendre('dark', 'sombre');
    await appuiLong();
    await attendre('system', 'systeme');
    const h = await hote();
    assert.equal(h.source, 'system');
    assert.equal(h.fond, FOND.light);
    const e = await etatPage(accueil);
    assert.equal(e.sombre, false, 'L’appui long ne doit pas aussi basculer comme un clic.');
    assert.equal(e.choix, 'systeme');
    assert.match(e.astuce, /^Thème actuel : /);
    const annonce = await accueil.evaluate(() => document.querySelector('.ula-annonce')?.textContent);
    assert.match(annonce ?? '', /^Thème : selon (le système|Windows)$/);
  });

  test('une page ouverte ensuite connaît le choix (agent utilisateur)', async () => {
    await cliquer();
    await attendre('dark', 'sombre');
    await accueil.goto(new URL('/_outils/todo/index.html', accueil.url()).href);
    await accueil.waitForSelector('.bouton-theme');
    const e = await etatPage(accueil);
    assert.equal(e.choix, 'sombre');
    assert.equal(e.sombre, true);
    assert.equal(e.titre, 'Passer en thème clair');
  });
});
