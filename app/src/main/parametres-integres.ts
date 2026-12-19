/* ==========================================================================
   Paramètres, documentation et paramétrage guidé dans la fenêtre des cours
   --------------------------------------------------------------------------
   Les paramètres (2.6.2), la documentation (2.7.0) puis le paramétrage guidé
   (2.14.2) ne sont plus des fenêtres du système : comme ceux de Modding
   Manager, ils s'ouvrent par-dessus la page, dans la fenêtre des cours. Une vue (WebContentsView)
   transparente couvre toute la fenêtre ; la page y dessine un voile sombre et
   un panneau centré (<html class="integre">, parametres.css et doc/doc.css).
   Échap, la croix ou un clic sur le voile la referment.

   Une vue par page, une seule fois chacune : rouverte depuis une autre fenêtre
   de cours, elle y est déplacée ; rouverte alors qu'elle est sous l'autre, elle
   passe devant. Fermée, elle est détruite (la page relit tout à la prochaine
   ouverture). Même pont (preload/parametres) et mêmes canaux que les fenêtres
   annexes ; ce qui leur était envoyé doit aussi être envoyé aux vues : envoyer().
   ========================================================================== */

import { BrowserWindow, WebContentsView, shell } from 'electron';
import type { WebContents } from 'electron';

import * as chemins from './chemins';
import type { IpcEvents } from '../shared/api';

let options: { zoom?: () => number } = {}; // commun aux trois vues

/** Réglages du module : zoom (facteur d'échelle de l'interface). */
export function configurer(o: { zoom?: () => number }): void {
  options = { ...options, ...o };
}

/** Une page posée par-dessus la fenêtre des cours. */
export interface Superposition {
  /** Ouvre la page (section : carte des paramètres ou page de la documentation) ; false sans fenêtre de cours. */
  ouvrir: (section?: string) => boolean;
  fermer: () => void;
  ouverts: () => boolean;
  /** Contenu de la vue (pour reconnaître l'émetteur d'un appel), ou null. */
  contenu: () => WebContents | null;
  /** Fenêtre des cours qui porte la vue, ou null. */
  fenetre: () => BrowserWindow | null;
  envoyer: <E extends keyof IpcEvents>(canal: E, valeur: IpcEvents[E]) => void;
  zoomer: (facteur: number) => void;
}

/** Fenêtre des cours à utiliser : celle qui a le focus, sinon la première visible. */
function fenetreDesCours(): BrowserWindow | null {
  const active = BrowserWindow.getFocusedWindow();
  if (active && !active.isDestroyed() && !active.studiesAnnexe) return active;
  const toutes = BrowserWindow.getAllWindows().filter((w) => !w.isDestroyed() && !w.studiesAnnexe);
  return (
    toutes.find((w) => w.isVisible() && !w.isMinimized()) || toutes.find((w) => w.isVisible()) || toutes[0] || null
  );
}

/**
 * Vue posée par-dessus la fenêtre des cours.
 * page        fenêtre construite par Vite (src/renderer/<page>)
 * canalAller  message envoyé à la page déjà ouverte pour aller à une section ou une page
 */
function superposition({
  page,
  canalAller,
}: {
  page: 'parametres' | 'doc' | 'guide';
  canalAller: 'parametres:section' | 'doc:aller' | 'guide:aller';
}): Superposition {
  let vue: WebContentsView | null = null; // vue de la page, ou null
  let hote: BrowserWindow | null = null; // fenêtre des cours qui la porte
  const EVENEMENTS = ['resize', 'maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen', 'restore'] as const;

  function placer(): void {
    if (!vue || !hote || hote.isDestroyed()) return;
    const [width, height] = hote.getContentSize();
    vue.setBounds({ x: 0, y: 0, width, height });
  }

  function detacher(): void {
    if (!hote) return;
    const f = hote;
    hote = null;
    for (const ev of EVENEMENTS) f.removeListener(ev as 'resize', placer);
    f.removeListener('closed', surFermetureHote);
    if (!f.isDestroyed() && vue) {
      try {
        f.contentView.removeChildView(vue);
      } catch {
        /* déjà retirée */
      }
    }
  }

  function surFermetureHote(): void {
    hote = null;
    fermer();
  }

  function attacher(f: BrowserWindow, v: WebContentsView): void {
    if (hote === f) {
      // Déjà là, peut-être sous l'autre vue : remise au-dessus
      f.contentView.addChildView(v);
      return;
    }
    detacher();
    hote = f;
    f.contentView.addChildView(v);
    placer();
    for (const ev of EVENEMENTS) f.on(ev as 'resize', placer);
    f.once('closed', surFermetureHote);
  }

  function creer(section?: string): WebContentsView {
    const v = new WebContentsView({
      webPreferences: {
        preload: chemins.pont('parametres'),
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
      },
    });
    vue = v;
    v.setBackgroundColor('#00000000');
    const wc = v.webContents;
    wc.setWindowOpenHandler(({ url }) => {
      if (/^https:\/\//i.test(url)) void shell.openExternal(url);
      return { action: 'deny' };
    });
    // La page ne quitte jamais sa page ; recharger la même page reste permis (langue)
    const sansAncre = (u: unknown): string => String(u).split('#')[0] ?? '';
    wc.on('will-navigate', (e, url) => {
      if (sansAncre(url) !== sansAncre(wc.getURL())) e.preventDefault();
    });
    // L'échelle de l'interface s'applique aussi aux paramètres (même lisibilité partout)
    wc.on('did-finish-load', () => {
      if (vue && options.zoom) wc.setZoomFactor(options.zoom());
    });
    // Page plantée : la vue est retirée, la fenêtre des cours reste utilisable
    wc.on('render-process-gone', () => fermer());
    void wc.loadFile(chemins.page(page), { hash: section || '' });
    return v;
  }

  /**
   * Ouvre la page par-dessus la fenêtre des cours (section : id d'une carte des
   * paramètres, ou page de la documentation). Renvoie false s'il n'y a aucune
   * fenêtre de cours pour la porter.
   */
  function ouvrir(section?: string): boolean {
    const f = fenetreDesCours();
    if (!f) return false;
    if (f.isMinimized()) f.restore();
    if (!f.isVisible()) f.show();
    f.focus();
    let v = vue;
    if (v) {
      attacher(f, v);
      if (section) v.webContents.send(canalAller, section);
    } else {
      v = creer(section);
      attacher(f, v);
    }
    v.webContents.focus();
    return true;
  }

  /** Referme la vue et rend le focus à la page des cours (ou à l'autre vue). */
  function fermer(): void {
    if (!vue) return;
    const f = hote;
    detacher();
    const v = vue;
    vue = null;
    try {
      if (!v.webContents.isDestroyed()) v.webContents.close();
    } catch {
      /* déjà fermée */
    }
    if (f && !f.isDestroyed() && f.isFocused()) {
      const autre = [...vues].find((x) => x.fenetre() === f);
      const page = autre && autre.contenu();
      if (page) page.focus();
      else f.webContents.focus();
    }
  }

  function ouverts(): boolean {
    return Boolean(vue);
  }

  /** Contenu de la vue (pour reconnaître l'émetteur d'un appel), ou null. */
  function contenu(): WebContents | null {
    return vue && !vue.webContents.isDestroyed() ? vue.webContents : null;
  }

  /** Fenêtre des cours qui porte la vue (dialogues du système), ou null. */
  function fenetre(): BrowserWindow | null {
    return hote && !hote.isDestroyed() ? hote : null;
  }

  /** Message à la page, si elle est ouverte. */
  function envoyer<E extends keyof IpcEvents>(canal: E, valeur: IpcEvents[E]): void {
    const wc = contenu();
    if (wc) wc.send(canal, valeur);
  }

  /** Nouvelle échelle de l'interface. */
  function zoomer(facteur: number): void {
    const wc = contenu();
    if (wc) wc.setZoomFactor(facteur);
  }

  const instance: Superposition = { ouvrir, fermer, ouverts, contenu, fenetre, envoyer, zoomer };
  vues.add(instance);
  return instance;
}

const vues = new Set<Superposition>();
const parametres = superposition({ page: 'parametres', canalAller: 'parametres:section' });
export const documentation = superposition({ page: 'doc', canalAller: 'doc:aller' });
// Paramétrage guidé (2.14.2) : panneau de taille moyenne (guide/guide.css) ; il garde son
// étape dans l'adresse et n'écoute pas canalAller
export const guide = superposition({ page: 'guide', canalAller: 'guide:aller' });

/** Fenêtre des cours qui porte la vue d'où vient un appel (dialogues du système), ou null. */
export function fenetreDeLaVue(emetteur: WebContents | null | undefined): BrowserWindow | null {
  for (const v of vues) if (emetteur && emetteur === v.contenu()) return v.fenetre();
  return null;
}

// Les paramètres restent l'export principal (main.ts, synchro.ts) ; la documentation et
// le guide à côté
export const { ouvrir, fermer, ouverts, contenu, fenetre, envoyer, zoomer } = parametres;
