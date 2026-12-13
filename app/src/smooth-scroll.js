'use strict';
/* Défilement des pages (2.14.1) : réglage « affichage.scroll » des paramètres, pour
   toutes les fenêtres de l'application (cours, accueil, quiz, atelier, paramètres,
   guide, documentation).

     off      désactivé : la molette et les liens internes déplacent la page d'un coup ;
     default  défaut : le défilement de Chromium, sans rien ajouter ;
     smooth   fluide : la molette fait glisser la page avec un amorti (un peu d'élan).

   Le script est injecté par le processus principal dans chaque page des fenêtres de
   l'application (et ses cadres), au chargement puis à chaque changement de réglage :
   les pages n'ont rien à charger, et leur politique de sécurité (CSP) ne s'applique pas
   au code injecté. Le pavé tactile et Ctrl + molette (zoom) gardent leur comportement,
   tout comme les zones qui gèrent elles-mêmes la molette (éditeurs de code, curseurs). */

const { webFrameMain } = require('electron');

const MODES = ['off', 'default', 'smooth'];

function validMode(value) {
  return MODES.includes(value) ? value : 'default';
}

// Pages de l'application seulement : serveur local, fichiers de l'appli. Une page du
// web ouverte dans une fenêtre annexe garde son propre défilement.
function isAppUrl(url) {
  return /^(file:|https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/)/.test(String(url || ''));
}

/* Code exécuté dans la page. Idempotent : une seconde injection change seulement le mode. */
/* global window, document, getComputedStyle, requestAnimationFrame */
function pageScript(mode) {
  const state =
    window.__ulaScroll ||
    (window.__ulaScroll = {
      mode: 'default',
      animations: new Map(),
    });
  state.mode = mode;
  if (state.installed) return;
  state.installed = true;

  const LINE = 40;
  // Amorti du mode fluide : part de l'écart restant parcourue en 1/60 s
  const EASE = 0.16;

  // Molette d'une souris (crans) plutôt que pavé tactile (petits pas continus)
  function isMouseWheel(e) {
    if (e.deltaMode !== 0) return true;
    const w = e.wheelDeltaY;
    return Boolean(w) && w % 120 === 0 && Math.abs(e.deltaY) >= 40;
  }

  function canScroll(el, dy) {
    const cs = getComputedStyle(el);
    if (!/(auto|scroll|overlay)/.test(cs.overflowY)) return false;
    if (el.scrollHeight <= el.clientHeight + 1) return false;
    return dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1;
  }

  // Zone qui défile sous le pointeur : le premier parent qui peut encore aller dans ce
  // sens, sinon la page
  function scrollerFor(target, dy) {
    for (let el = target; el && el !== document.body && el !== document.documentElement; el = el.parentElement)
      if (el.nodeType === 1 && canScroll(el, dy)) return el;
    return document.scrollingElement || document.documentElement;
  }

  function ownsWheel(target) {
    return Boolean(
      target.closest &&
      target.closest(
        'textarea, select, input[type=range], input[type=number], canvas, iframe, .monaco-editor, .CodeMirror, [data-ula-wheel]',
      ),
    );
  }

  function pixels(e, scroller) {
    if (e.deltaMode === 1) return e.deltaY * LINE;
    if (e.deltaMode === 2) return e.deltaY * scroller.clientHeight;
    return e.deltaY;
  }

  function animate(scroller, delta) {
    const max = scroller.scrollHeight - scroller.clientHeight;
    let a = state.animations.get(scroller);
    // Défilement fait entre-temps par une autre voie (barre, clavier) : on repart de là
    if (!a || Math.abs(scroller.scrollTop - a.position) > 2) {
      a = { position: scroller.scrollTop, target: scroller.scrollTop, frame: 0, time: 0 };
      state.animations.set(scroller, a);
    }
    a.target = Math.max(0, Math.min(max, a.target + delta));
    if (a.frame) return;
    a.time = performance.now();
    const step = (now) => {
      const dt = Math.min(64, now - a.time);
      a.time = now;
      const k = 1 - Math.pow(1 - EASE, dt / (1000 / 60));
      a.position += (a.target - a.position) * k;
      if (Math.abs(a.target - a.position) < 0.5) a.position = a.target;
      // « instant » : une page en scroll-behavior: smooth animerait chaque pas une seconde fois
      scroller.scrollTo({ top: a.position, behavior: 'instant' });
      if (a.position !== a.target && state.mode === 'smooth') a.frame = requestAnimationFrame(step);
      else {
        a.frame = 0;
        state.animations.delete(scroller);
      }
    };
    a.frame = requestAnimationFrame(step);
  }

  window.addEventListener(
    'wheel',
    (e) => {
      if (state.mode === 'default' || e.defaultPrevented || e.ctrlKey || e.shiftKey || !e.deltaY) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || !isMouseWheel(e) || ownsWheel(e.target)) return;
      const scroller = scrollerFor(e.target, e.deltaY);
      if (!canScroll(scroller, e.deltaY) && scroller !== (document.scrollingElement || document.documentElement))
        return;
      e.preventDefault();
      const delta = pixels(e, scroller);
      if (state.mode === 'off') scroller.scrollBy({ top: delta, behavior: 'instant' });
      else animate(scroller, delta);
    },
    { passive: false },
  );
}

/** Feuille ajoutée en mode désactivé : plus aucune animation de défilement (liens internes, scrollIntoView). */
const CSS_OFF = 'html, html * { scroll-behavior: auto !important; }';

function create(getMode) {
  const insertedCss = new WeakMap();

  function applyToFrame(frame, mode) {
    if (!frame || frame.isDestroyed?.() || !isAppUrl(frame.url)) return;
    frame.executeJavaScript(`(${pageScript})(${JSON.stringify(mode)})`).catch(() => {});
  }

  async function applyToContents(contents) {
    if (!contents || contents.isDestroyed() || !isAppUrl(contents.getURL())) return;
    const mode = validMode(getMode());
    for (const frame of contents.mainFrame.framesInSubtree) applyToFrame(frame, mode);
    const key = insertedCss.get(contents);
    if (mode === 'off' && !key) {
      insertedCss.set(contents, 'pending');
      try {
        insertedCss.set(contents, await contents.insertCSS(CSS_OFF));
      } catch (e) {
        insertedCss.delete(contents);
      }
    } else if (mode !== 'off' && key && key !== 'pending') {
      insertedCss.delete(contents);
      contents.removeInsertedCSS(key).catch(() => {});
    }
  }

  /** À appeler une fois : suit chaque page qui se charge. */
  function install(app) {
    app.on('web-contents-created', (e, contents) => {
      contents.on('dom-ready', () => {
        insertedCss.delete(contents); // une nouvelle page n'a plus la feuille de la précédente
        applyToContents(contents);
      });
      contents.on('did-frame-finish-load', (ev, isMainFrame, processId, routingId) => {
        if (isMainFrame) return;
        applyToFrame(webFrameMain.fromId(processId, routingId), validMode(getMode()));
      });
    });
  }

  /** Le réglage a changé : toutes les pages ouvertes le suivent tout de suite. */
  function announce(webContentsList) {
    for (const contents of webContentsList) applyToContents(contents);
  }

  return { install, announce };
}

module.exports = { MODES, validMode, isAppUrl, pageScript, create };
