/* Défilement des pages (2.14.1), code exécuté DANS la page : injecté par le processus
   principal (src/main/smooth-scroll.ts) dans chaque page des fenêtres de l'application et
   ses cadres, au chargement puis à chaque changement du réglage « affichage.scroll ».

   Compilé en JavaScript à la construction (import `?script`, scripts/script-plugin.ts) puis
   injecté sous la forme `(() => { const ULA_SCROLL_MODE = "…"; <ce code> })()`. Idempotent :
   une seconde injection change seulement le mode. Ce fichier n'est un module que pour la
   vérification des types : sa ligne `export {}` disparaît à la compilation. */

import type { ModeDefilement as Mode } from '../../shared/api';

interface Animation {
  position: number;
  target: number;
  frame: number;
  time: number;
}

interface EtatDefilement {
  mode: Mode;
  animations: Map<Element, Animation>;
  installed?: boolean;
}

declare global {
  interface Window {
    __ulaScroll?: EtatDefilement;
  }
}

/** Fourni par l'injection (smooth-scroll.ts). */
declare const ULA_SCROLL_MODE: Mode;

function installer(mode: Mode): void {
  const state: EtatDefilement =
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
  function isMouseWheel(e: WheelEvent & { wheelDeltaY?: number }): boolean {
    if (e.deltaMode !== 0) return true;
    const w = e.wheelDeltaY ?? 0;
    return Boolean(w) && w % 120 === 0 && Math.abs(e.deltaY) >= 40;
  }

  function canScroll(el: Element, dy: number): boolean {
    const cs = getComputedStyle(el);
    if (!/(auto|scroll|overlay)/.test(cs.overflowY)) return false;
    if (el.scrollHeight <= el.clientHeight + 1) return false;
    return dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1;
  }

  // Zone qui défile sous le pointeur : le premier parent qui peut encore aller dans ce
  // sens, sinon la page
  function scrollerFor(target: Element, dy: number): Element {
    for (
      let el: Element | null = target;
      el && el !== document.body && el !== document.documentElement;
      el = el.parentElement
    )
      if (el.nodeType === 1 && canScroll(el, dy)) return el;
    return document.scrollingElement || document.documentElement;
  }

  function ownsWheel(target: Element): boolean {
    return Boolean(
      target.closest(
        'textarea, select, input[type=range], input[type=number], canvas, iframe, .monaco-editor, .CodeMirror, [data-ula-wheel]',
      ),
    );
  }

  function pixels(e: WheelEvent, scroller: Element): number {
    if (e.deltaMode === 1) return e.deltaY * LINE;
    if (e.deltaMode === 2) return e.deltaY * scroller.clientHeight;
    return e.deltaY;
  }

  function animate(scroller: Element, delta: number): void {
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
    const anim = a;
    const step = (now: number): void => {
      const dt = Math.min(64, now - anim.time);
      anim.time = now;
      const k = 1 - Math.pow(1 - EASE, dt / (1000 / 60));
      anim.position += (anim.target - anim.position) * k;
      if (Math.abs(anim.target - anim.position) < 0.5) anim.position = anim.target;
      // « instant » : une page en scroll-behavior: smooth animerait chaque pas une seconde fois
      scroller.scrollTo({ top: anim.position, behavior: 'instant' });
      if (anim.position !== anim.target && state.mode === 'smooth') anim.frame = requestAnimationFrame(step);
      else {
        anim.frame = 0;
        state.animations.delete(scroller);
      }
    };
    a.frame = requestAnimationFrame(step);
  }

  window.addEventListener(
    'wheel',
    (e) => {
      if (state.mode === 'default' || e.defaultPrevented || e.ctrlKey || e.shiftKey || !e.deltaY) return;
      const cible = e.target instanceof Element ? e.target : document.documentElement;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || !isMouseWheel(e) || ownsWheel(cible)) return;
      const scroller = scrollerFor(cible, e.deltaY);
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

installer(ULA_SCROLL_MODE);

export {};
