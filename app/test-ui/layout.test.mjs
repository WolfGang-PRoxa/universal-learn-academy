// Tests de mise en page dans la vraie fenêtre (Electron), standard « Mise en page adaptative »
// d'apps-hub (2.14.0, sur le modèle de CV Studio) : l'accueil, les paramètres et la
// documentation (2.14.2) occupent la place disponible et s'y adaptent en continu, sans
// débordement, du petit écran au très grand ; le paramétrage guidé (2.14.2) s'ouvre dans la
// fenêtre des cours, pas dans une fenêtre du système.
// Lancement : npm run test:layout (sous Linux sans écran : xvfb-run -a npm run test:layout).
// Les pages de cours (charte) ne sont pas encore couvertes : chantier à part.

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

/** Fenêtres essayées : petite fenêtre, petit portable, écran courant, grand écran 1440p. */
const WIDTHS = [
  [800, 600],
  [1100, 760],
  [1600, 900],
  [2560, 1400],
];

/** Pages de documentation essayées : courte avec un tableau, tableaux de code, nombreuses sections. */
const DOC_PAGES = ['bienvenue', 'architecture', 'parametres'];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* global document, getComputedStyle, innerWidth, innerHeight -- les mesures s'exécutent dans la page */

/** Mesures communes : débordement horizontal de la page et des zones qui défilent. */
function measurePage(contentSelector) {
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  };
  const content = document.querySelector(contentSelector);
  const rect = content ? content.getBoundingClientRect() : { left: 0, right: 0, width: 0 };
  const scrollers = [...document.querySelectorAll('*')].filter((el) => {
    const overflow = getComputedStyle(el).overflowX;
    return (overflow === 'auto' || overflow === 'scroll') && visible(el);
  });
  const cards = [...document.querySelectorAll('#cartes > .carte')].filter(visible).map((el) => {
    const r = el.getBoundingClientRect();
    return { id: el.id, left: Math.round(r.left), width: Math.round(r.width), large: el.classList.contains('large') };
  });
  // Éléments coupés : un texte, un bouton ou un champ qui sort à droite de la fenêtre
  const cut = [...document.querySelectorAll('button, input, select, label, h1, h2, p, a')]
    .filter((el) => visible(el) && el.getBoundingClientRect().right > innerWidth + 1)
    .map((el) => `${el.tagName.toLowerCase()} ${(el.textContent || el.id || '').trim().slice(0, 30)}`)
    .slice(0, 5);
  return {
    innerWidth,
    pageScrollWidth: document.documentElement.scrollWidth,
    contentLeft: rect.left,
    contentRight: rect.right,
    contentWidth: rect.width,
    horizontalScroll: scrollers
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`),
    cards,
    cut,
  };
}

/** Documentation : page à côté du sommaire, sections en colonnes, rien d'invisible ni de superposé. */
function measureDoc() {
  const box = (el) => el.getBoundingClientRect();
  const panel = box(document.querySelector('#panneau'));
  const scroller = box(document.querySelector('#defilement'));
  const page = box(document.querySelector('#page'));
  const sections = [...document.querySelectorAll('#page .section-doc')].map((el) => {
    const r = box(el);
    return { left: Math.round(r.left), top: r.top, right: r.right, bottom: r.bottom, width: Math.round(r.width) };
  });
  const overlaps = [];
  sections.forEach((a, i) =>
    sections.slice(i + 1).forEach((b, j) => {
      const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (x > 1 && y > 1) overlaps.push(`${i}/${i + j + 1}`);
    }),
  );
  // Contenu présent mais invisible (opacité nulle héritée d'une autre feuille de style…)
  const invisible = [...document.querySelectorAll('#page *')]
    .filter((el) => Number(getComputedStyle(el).opacity) === 0 || getComputedStyle(el).visibility === 'hidden')
    .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`)
    .slice(0, 5);
  // Éléments qui sortent de leur section (tableau ou code trop larges)
  const escaping = [...document.querySelectorAll('#page .section-doc')].flatMap((section) => {
    const r = box(section);
    return [...section.querySelectorAll('*')]
      .filter((el) => box(el).right > r.right + 1)
      .map((el) => `${el.tagName.toLowerCase()} ${(el.textContent || '').trim().slice(0, 30)}`);
  });
  return {
    available: scroller.right - scroller.left,
    pageWidth: page.width,
    rightGap: panel.right - page.right,
    sections,
    overlaps,
    invisible,
    escaping: escaping.slice(0, 5),
  };
}

/** Paramétrage guidé : panneau centré dans la fenêtre, contenu qui ne sort pas du panneau. */
function measureGuide() {
  // Sans panneau (ancien guide dans une fenêtre du système), la page entière
  const panel = (document.querySelector('#panneau') || document.body).getBoundingClientRect();
  const outside = [...document.querySelectorAll('body button, body h1, body p, body li')]
    .filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && (r.right > panel.right + 1 || r.left < panel.left - 1);
    })
    .map((el) => `${el.tagName.toLowerCase()} ${(el.textContent || '').trim().slice(0, 30)}`);
  return {
    innerWidth,
    innerHeight,
    left: panel.left,
    right: panel.right,
    top: panel.top,
    bottom: panel.bottom,
    width: panel.width,
    height: panel.height,
    outside,
  };
}

describe('mise en page adaptative', { timeout: 300_000 }, () => {
  let app;
  let userData;
  const results = {};

  async function page(predicate) {
    for (let i = 0; i < 120; i += 1) {
      const found = app.windows().find((w) => !w.isClosed() && predicate(w.url()));
      if (found) return found;
      await sleep(500);
    }
    throw new Error('fenêtre introuvable');
  }

  /** Fenêtres du système ouvertes : titre et rôle (fenêtre annexe ou de cours). */
  const systemWindows = () =>
    app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()
        .filter((w) => !w.isDestroyed())
        .map((w) => ({ title: w.getTitle(), annex: Boolean(w.studiesAnnexe) })),
    );

  before(async () => {
    userData = fs.mkdtempSync(path.join(os.tmpdir(), 'ula-layout-'));
    // Langue déjà choisie : pas de fenêtre de choix au premier lancement
    fs.writeFileSync(path.join(userData, 'parametres.json'), JSON.stringify({ langue: 'fr' }));
    app = await _electron.launch({
      executablePath: electronPath,
      args: [root, '--no-sandbox'],
      cwd: root,
      env: { ...process.env, NODE_OPTIONS: '', ULA_USER_DATA: userData, ULA_QUIET_LOG: '1' },
    });
    const home = await page((url) => url.startsWith('http'));
    await home.waitForLoadState('load');
    await home.waitForSelector('main');

    for (const [width, height] of WIDTHS) {
      await app.evaluate(
        ({ BrowserWindow }, size) => {
          const win = BrowserWindow.getAllWindows().find((w) => !w.studiesAnnexe && w.isVisible());
          win.unmaximize();
          win.setContentSize(size[0], size[1]);
        },
        [width, height],
      );
      await sleep(800);
      results[`home@${width}`] = await home.evaluate(measurePage, 'main');

      await app.evaluate(() => global.studiesHote.ouvrirParametres('affichage'));
      const settings = await page((url) => url.includes('/parametres/index.html'));
      await settings.waitForSelector('#cartes > .carte');
      await sleep(800);
      results[`settings@${width}`] = await settings.evaluate(measurePage, '#panneau');
      await settings.keyboard.press('Escape');
      await sleep(400);

      for (const id of DOC_PAGES) {
        await app.evaluate((_, pageId) => global.studiesHote.ouvrirDocumentation(pageId), id);
        const doc = await page((url) => url.includes('/doc/index.html'));
        await doc.waitForFunction((pageId) => document.querySelector('#sommaire a.actif')?.dataset.page === pageId, id);
        await doc.waitForSelector('#page h1');
        await sleep(600);
        results[`doc-${id}@${width}`] = await doc.evaluate(measurePage, '#panneau');
        results[`doc-${id}@${width}`].doc = await doc.evaluate(measureDoc);
      }

      // Paramétrage guidé, ouvert depuis la documentation : il passe devant elle, dans la
      // même fenêtre, sans fenêtre du système de plus
      const before = await systemWindows();
      const doc = await page((url) => url.includes('/doc/index.html'));
      await doc.click('#guide');
      const guide = await page((url) => url.includes('/guide/index.html'));
      await guide.waitForSelector('#etape h1');
      await sleep(600);
      results[`guide@${width}`] = {
        ...(await guide.evaluate(measurePage, '#panneau')),
        panel: await guide.evaluate(measureGuide),
        windowsBefore: before,
        windowsOpen: await systemWindows(),
      };
      // La page se ferme pendant l'appui : l'erreur « page fermée » n'en est pas une
      await guide.keyboard.press('Escape').catch(() => {});
      await sleep(600);
      results[`guide@${width}`].closedByEscape = !app
        .windows()
        .some((w) => !w.isClosed() && w.url().includes('/guide/index.html'));
      results[`guide@${width}`].docStillOpen = app
        .windows()
        .some((w) => !w.isClosed() && w.url().includes('/doc/index.html'));
      await doc.keyboard.press('Escape').catch(() => {});
      await sleep(400);
    }
  });

  after(async () => {
    // L'application reste en arrière-plan à la fermeture de sa fenêtre : arrêt direct
    const child = app?.process();
    if (child && child.exitCode === null) {
      const exited = new Promise((resolve) => child.once('exit', resolve));
      child.kill();
      await exited;
    }
    if (userData) fs.rmSync(userData, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });

  for (const view of ['home', 'settings', ...DOC_PAGES.map((id) => `doc-${id}`), 'guide'])
    for (const [width] of WIDTHS) {
      const key = `${view}@${width}`;

      test(`${key} : rien ne dépasse, pas de défilement horizontal`, () => {
        const m = results[key];
        assert.ok(m.pageScrollWidth <= m.innerWidth, `page de ${m.pageScrollWidth} px pour ${m.innerWidth} px`);
        assert.deepEqual(m.horizontalScroll, []);
        assert.deepEqual(m.cut, []);
      });

      if (view === 'guide') continue;
      test(`${key} : le contenu occupe la largeur de la fenêtre`, () => {
        const m = results[key];
        // Accueil : marges latérales fluides ; paramètres : panneau centré, marge réduite
        const share = m.contentWidth / m.innerWidth;
        assert.ok(share >= 0.9, `contenu sur ${Math.round(share * 100)} % de la largeur`);
        assert.ok(m.contentRight <= m.innerWidth + 1, `contenu jusqu'à ${Math.round(m.contentRight)} px`);
      });
    }

  test('paramètres : cartes de largeur lisible, plus de colonnes sur grand écran', () => {
    const columns = (m) => new Set(m.cards.filter((card) => !card.large).map((card) => card.left)).size;
    // Largeur d'une colonne : la plus petite carte (la dernière carte d'une ligne incomplète
    // s'élargit jusqu'au bord, Parametres.tsx)
    for (const [width] of WIDTHS) {
      const m = results[`settings@${width}`];
      const column = Math.min(...m.cards.filter((c) => !c.large).map((c) => c.width));
      assert.ok(column >= 300 && column <= 960, `colonnes de ${column} px à ${width} px`);
    }
    const counts = WIDTHS.map(([width]) => columns(results[`settings@${width}`]));
    assert.ok(counts.at(-1) > counts[1], `colonnes : ${counts.join(' → ')}`);
    assert.ok(counts.at(-1) >= 3, `seulement ${counts.at(-1)} colonnes à 2560 px`);
  });

  for (const id of DOC_PAGES)
    for (const [width] of WIDTHS) {
      const key = `doc-${id}@${width}`;

      test(`${key} : la page occupe toute la place à côté du sommaire`, () => {
        const { doc } = results[key];
        const share = doc.pageWidth / doc.available;
        assert.ok(share >= 0.9, `page sur ${Math.round(share * 100)} % de la place (${Math.round(doc.pageWidth)} px)`);
        assert.ok(doc.rightGap <= 0.03 * width + 40, `${Math.round(doc.rightGap)} px vides à droite`);
      });

      test(`${key} : sections lisibles, ni superposées, ni invisibles, rien ne dépasse`, () => {
        const { doc } = results[key];
        assert.ok(doc.sections.length > 0, 'aucune section');
        for (const section of doc.sections)
          assert.ok(section.width >= 300 && section.width <= 960, `section de ${section.width} px`);
        assert.deepEqual(doc.overlaps, []);
        assert.deepEqual(doc.invisible, []);
        assert.deepEqual(doc.escaping, []);
      });
    }

  test('documentation : plus de colonnes de sections sur grand écran', () => {
    for (const id of DOC_PAGES) {
      const columns = WIDTHS.map(
        ([width]) => new Set(results[`doc-${id}@${width}`].doc.sections.map((s) => s.left)).size,
      );
      const message = `${id} : colonnes ${columns.join(' → ')}`;
      for (let i = 1; i < columns.length; i += 1) assert.ok(columns[i] >= columns[i - 1], message);
      assert.ok(columns.at(-1) >= 3, message);
      assert.ok(columns.at(-1) > columns[1], message);
    }
  });

  for (const [width] of WIDTHS) {
    const key = `guide@${width}`;

    test(`${key} : le guide s'ouvre dans la fenêtre des cours, pas dans une fenêtre du système`, () => {
      const m = results[key];
      assert.deepEqual(m.windowsOpen, m.windowsBefore);
      assert.ok(!m.windowsOpen.some((w) => w.annex), JSON.stringify(m.windowsOpen));
    });

    test(`${key} : panneau centré, dans la fenêtre, rien ne dépasse`, () => {
      const { panel } = results[key];
      assert.ok(panel.left >= 0 && panel.right <= panel.innerWidth, `panneau de ${panel.left} à ${panel.right}`);
      assert.ok(panel.top >= 0 && panel.bottom <= panel.innerHeight, `panneau de ${panel.top} à ${panel.bottom}`);
      assert.ok(Math.abs(panel.left - (panel.innerWidth - panel.right)) <= 2, 'panneau décentré');
      assert.ok(panel.width >= 0.3 * panel.innerWidth, `panneau de ${Math.round(panel.width)} px seulement`);
      assert.deepEqual(panel.outside, []);
    });

    test(`${key} : Échap referme le guide et rend la documentation`, () => {
      assert.ok(results[key].closedByEscape, 'guide encore ouvert');
      assert.ok(results[key].docStillOpen, 'documentation refermée avec le guide');
    });
  }

  test('le panneau du guide suit la taille de la fenêtre', () => {
    const widths = WIDTHS.map(([width]) => results[`guide@${width}`].panel.width);
    const message = `largeurs : ${widths.map(Math.round).join(' → ')}`;
    for (let i = 1; i < widths.length; i += 1) assert.ok(widths[i] > widths[i - 1], message);
  });

  test("le panneau des paramètres s'élargit avec la fenêtre", () => {
    const widths = WIDTHS.map(([width]) => results[`settings@${width}`].contentWidth);
    const message = `largeurs : ${widths.map(Math.round).join(' → ')}`;
    for (let i = 1; i < widths.length; i += 1) assert.ok(widths[i] > widths[i - 1], message);
  });
});
