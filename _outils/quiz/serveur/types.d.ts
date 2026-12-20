// Contrat du serveur local avec les extensions des outils (_outils/<outil>/serveur/extension.js,
// chargées par lib/extensions.js) : ce que le serveur leur prête, ce qu'elles exportent.

import type { IncomingMessage, ServerResponse } from 'http';

/** Corps JSON d'une requête, à vérifier champ par champ. */
export type Corps = Record<string, unknown>;

/** Ce que le serveur prête aux extensions (outilsExtensions() de serveur.js). */
export interface OutilsServeur {
  envoyerJson(res: ServerResponse, statut: number, objet: unknown): void;
  erreur(res: ServerResponse, statut: number, message: string): void;
  lireCorps(req: IncomingMessage, limite?: number): Promise<Corps>;
  relayer(res: ServerResponse, session: string, appel: Appel<ResultatIa>): Relais;
  chemins: typeof import('./lib/chemins');
  reglages: typeof import('./lib/reglages');
  claude: typeof import('./lib/claude');
  catalogue: typeof import('./lib/catalogue');
  archives: typeof import('./lib/archives');
  assistant: typeof import('./lib/assistant');
  quota(q: unknown): void;
}

/** Ce qu'exporte une extension. */
export interface Extension {
  /** Les routes /api/<nom>/… lui sont confiées. */
  nom: string;
  /** Route sans le préfixe ; false si elle n'est pas traitée. */
  api(route: string, req: IncomingMessage, res: ServerResponse, outils: OutilsServeur): Promise<unknown>;
  /** Facultatif : appelé une fois que le serveur écoute. */
  demarrer?(outils: OutilsServeur): void;
  /** Facultatif : ce que l'extension ajoute à l'inventaire d'un cours (travaux de l'atelier). */
  travauxMatiere?(dossier: string, relatif: (abs: string) => string, travail: string | null): unknown[];
}

/* Appels aux IA (lib/claude.js, codex.js, gemini.js) ----------------------------- */

/** Événement relayé pendant un appel. */
export type EvenementIa =
  | { type: 'debut'; modele: string | null }
  | { type: 'texte'; texte: string }
  | { type: 'etape'; texte: string }
  | { type: 'outil'; nom: string; detail: string }
  | { type: 'quota'; info: unknown }
  | { type: 'bascule'; de: string; vers: string; raison: string };

/** Options d'un appel (détail dans lib/claude.js, lancerClaude() et lancer()). */
export interface OptionsAppel {
  usage: string;
  message?: string;
  systeme?: string | null;
  session?: string;
  reprendre?: boolean;
  persistance?: boolean;
  outils?: string;
  autorises?: string;
  permission?: string;
  dossiers?: string[];
  schema?: unknown;
  cwd?: string;
  delai?: number;
  journalTexte?: boolean;
  surEvenement?: (e: EvenementIa) => void;
  /** lancer() : IA à essayer en premier, ou seule avec `seul`. */
  fournisseur?: string;
  seul?: boolean;
  fournisseurSession?: string | null;
  messageSansReprise?: string;
  ecritureBloquante?: boolean;
}

/** Réponse d'un outil. */
export interface ResultatAppel {
  texte: string;
  session: string | null | undefined;
  structure: unknown;
  duree?: number;
  cout?: number;
  modele: string | null;
}

/** Relais d'une IA à la suivante. */
export interface Bascule {
  de: string;
  raison: string;
}

/** Réponse de lancer() : celle de l'outil qui a répondu. */
export type ResultatIa = ResultatAppel & { fournisseur: string; bascules: Bascule[] };

/** Appel en cours. */
export interface Appel<R = ResultatAppel> {
  promesse: Promise<R>;
  arreter(): void;
}

/** Appel relayé à la page sur un flux d'événements (relayer() de serveur.js). */
export interface Relais {
  surEvenement(e: EvenementIa): void;
  /** Envoie la réponse (ou l'erreur) à la fin de l'appel, puis ferme le flux. */
  fin(): void;
}
