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
   tout comme les zones qui gèrent elles-mêmes la molette (éditeurs de code, curseurs).
   Le code de la page est dans src/renderer/injecte/defilement.ts. */

import { webFrameMain } from 'electron';
import type { App, WebContents, WebFrameMain } from 'electron';

import pageScript from '../renderer/injecte/defilement.ts?script';
import type { ModeDefilement } from '../shared/api';

export const MODES: readonly ModeDefilement[] = ['off', 'default', 'smooth'];

export function validMode(value: unknown): ModeDefilement {
  return MODES.includes(value as ModeDefilement) ? (value as ModeDefilement) : 'default';
}

// Pages de l'application seulement : serveur local, fichiers de l'appli. Une page du
// web ouverte dans une fenêtre annexe garde son propre défilement.
export function isAppUrl(url: unknown): boolean {
  return /^(file:|https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/)/.test(String(url || ''));
}

/** Feuille ajoutée en mode désactivé : plus aucune animation de défilement (liens internes, scrollIntoView). */
const CSS_OFF = 'html, html * { scroll-behavior: auto !important; }';

/** Code injecté dans une page pour le mode donné (renderer/injecte/defilement.ts, compilé). */
export function scriptPour(mode: ModeDefilement): string {
  return `(() => {\nconst ULA_SCROLL_MODE = ${JSON.stringify(mode)};\n${pageScript}})()`;
}

export function create(getMode: () => unknown): {
  install: (app: App) => void;
  announce: (list: WebContents[]) => void;
} {
  const insertedCss = new WeakMap<WebContents, string>();

  function applyToFrame(frame: WebFrameMain | null | undefined, mode: ModeDefilement): void {
    if (!frame || frame.isDestroyed() || !isAppUrl(frame.url)) return;
    frame.executeJavaScript(scriptPour(mode)).catch(() => {});
  }

  async function applyToContents(contents: WebContents): Promise<void> {
    if (!contents || contents.isDestroyed() || !isAppUrl(contents.getURL())) return;
    const mode = validMode(getMode());
    for (const frame of contents.mainFrame.framesInSubtree) applyToFrame(frame, mode);
    const key = insertedCss.get(contents);
    if (mode === 'off' && !key) {
      insertedCss.set(contents, 'pending');
      try {
        insertedCss.set(contents, await contents.insertCSS(CSS_OFF));
      } catch {
        insertedCss.delete(contents);
      }
    } else if (mode !== 'off' && key && key !== 'pending') {
      insertedCss.delete(contents);
      contents.removeInsertedCSS(key).catch(() => {});
    }
  }

  /** À appeler une fois : suit chaque page qui se charge. */
  function install(app: App): void {
    app.on('web-contents-created', (_e, contents) => {
      contents.on('dom-ready', () => {
        insertedCss.delete(contents); // une nouvelle page n'a plus la feuille de la précédente
        void applyToContents(contents);
      });
      contents.on('did-frame-finish-load', (_ev, isMainFrame, processId, routingId) => {
        if (isMainFrame) return;
        applyToFrame(webFrameMain.fromId(processId, routingId), validMode(getMode()));
      });
    });
  }

  /** Le réglage a changé : toutes les pages ouvertes le suivent tout de suite. */
  function announce(webContentsList: WebContents[]): void {
    for (const contents of webContentsList) void applyToContents(contents);
  }

  return { install, announce };
}
