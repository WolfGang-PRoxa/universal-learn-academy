// Charte des cours (cours.js) : ce que la page lui offre (highlight.js, KaTeX) et ce qu'elle
// offre aux autres scripts et à l'application installée (fonctions window.*).

/** État de la synchronisation, donné par l'hôte (application installée, synchro.js). */
interface EtatSynchroBarre {
  /** en-cours, synchronise, a-jour, hors-ligne, jamais, ou un problème. */
  etat: string;
  /** Date de la dernière synchronisation (ISO). */
  a?: string | null;
  message?: string;
  /** Synchronisation automatique activée. */
  auto?: boolean;
}

/** Options de l'appui long (ulaAppuiLong). */
interface OptionsAppuiLong {
  /** Durée de l'appui, en ms (450). */
  duree?: number;
  /** Déplacement toléré, en px (8). */
  marge?: number;
  surAppui?(e: PointerEvent): void;
  /** Le menu contextuel est bloqué tant que ceci répond vrai. */
  bloquerMenu?(): boolean;
  /** Avant un clic simple ; false l'annule. */
  avantClic?(e: MouseEvent): unknown;
}

/** Traitements de la charte, pour un contenu construit après le chargement (quiz…). */
interface Charte {
  preparerCode(zone: ParentNode): void;
  preparerTableaux(zone: ParentNode): void;
  preparerLiens(zone: ParentNode): void;
  rendreMaths(zone: HTMLElement): void;
}

/** highlight.js, s'il est chargé. */
interface HljsCharte {
  configure(options: { ignoreUnescapedHTML?: boolean }): void;
  getLanguage(nom: string): unknown;
  highlightElement(code: HTMLElement): void;
}

interface Window {
  /** L'hôte a appliqué son thème (« system », « light » ou « dark ») : la page retire le
   *  sien et refait l'infobulle du bouton de thème. */
  ulaTheme(choix?: string): void;
  /** Langue de l'application changée : la barre est refaite (et ula:langue est émis). */
  ulaLangue(code: string): void;
  ulaLangueCourante(): string;
  ulaSynchro(etat: EtatSynchroBarre | null): void;
  charteVoletLateral(): void;
  ulaAppuiLong(cible: HTMLElement, options?: OptionsAppuiLong): { annuler(): void };
  /** Délai des infobulles (ms). */
  ulaInfobulles(ms: unknown): void;
  Charte: Charte;
  hljs?: HljsCharte;
  /** KaTeX, extension auto-render. */
  renderMathInElement?(zone: HTMLElement, options: Record<string, unknown>): void;
}

/** Titre h2/h3 d'un cours, numéroté (preparerTitres). */
interface TitreCours {
  el: HTMLElement;
  niveau: number;
  texte: string;
  num: string;
}

/** Sommaire construit : ses liens, avec le titre de chacun (suivi de la section courante). */
interface SommaireCours {
  nav: HTMLElement;
  liens: { titre: HTMLElement; lien: HTMLAnchorElement }[];
}

/** Tracé d'une icône SVG : [balise, attributs]. */
type TraceSvg = [string, Record<string, string>];
