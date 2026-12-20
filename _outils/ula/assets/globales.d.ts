// Globales des pages de l'accueil (scripts classiques du navigateur, sans module) et
// réponses de l'API /api/ula/… (serveur/extension.ts) qu'elles lisent.
// Ordre de chargement : textes.js, puis accueil.js et admin-soumissions.js
// (accueil.html), ou cadre-soumission.js (cadre-soumission.html).

/* -- Données partagées avec le serveur (lib/types.d.ts) ------------------------- */

type Soumission = import('../lib/types').Soumission;
type EtatCours = import('../lib/types').EtatCours;
type CoursCatalogue = import('../lib/types').CoursCatalogue;
type Pack = import('../lib/types').Pack;
type CursusExemple = import('../lib/types').CursusExemple;
type NoeudCursus = import('../lib/types').NoeudCursus;
type Generation = import('../lib/types').Generation;
type FicheSoumission = import('../lib/types').FicheSoumission;
type ContenuListe = import('../lib/types').ContenuListe;
type Etape = import('../lib/types').Etape;

/* -- Textes (textes.js) ----------------------------------------------------------- */

/** Textes par langue puis par clé. */
type Textes = Record<string, Record<string, string>>;
/** Variables d'un texte : {nom}. */
type Vars = Record<string, string | number | null | undefined>;

/* -- Réponses de l'API ------------------------------------------------------------ */

/** Un cours installé (explore/), dans GET ula/etat. */
interface CoursInstalle {
  id: string;
  domaine: string;
  chemin: string;
  titre: string;
  niveau: string;
  origine: string;
  teinte: string;
  description: string;
  /** Page d'accueil du cours, ou null s'il n'est pas encore généré. */
  accueil: string | null;
}

/** GET ula/etat (et les routes des profils, qui le renvoient). */
interface EtatAccueil {
  racine: string;
  source: boolean;
  session: string;
  profils: { nom: string; cree: string | null }[];
  profil: string | null;
  cours: CoursInstalle[];
  /** POST ula/profils seulement. */
  cursusExemple?: CursusApplique | { erreur: string } | null;
}

/** GET ula/cursus */
interface ReponseCursus {
  profil: string | null;
  arbre: NoeudCursus | null;
}

/** POST ula/cursus/appliquer */
interface CursusApplique {
  cursus: string;
  titre: string;
  dossiers: string[];
  cours: number;
  aTelecharger: number;
  telechargement: boolean;
  erreur?: undefined;
}

/** Un cours du catalogue en ligne, avec son état sur ce poste. */
interface CoursEnLigne extends CoursCatalogue {
  etat: EtatCours;
}
interface PackEnLigne extends Pack {
  court: string;
  etat: EtatCours;
  taille: number;
  nombre: number;
}
interface CursusEnLigne extends Omit<CursusExemple, 'packs'> {
  packs: { pack: string; dossier: string; cours: string[] }[];
  nombre: number;
  taille: number;
}
/** Suivi d'un téléchargement lancé depuis l'accueil. */
interface SuiviInstallation {
  etat: 'en_cours' | 'erreur' | 'terminee';
  journal: string[];
  erreur: string | null;
}
/** GET ula/catalogue */
interface ListeCatalogue {
  genere?: string;
  source: boolean;
  cours: CoursEnLigne[];
  packs: PackEnLigne[];
  cursus: CursusEnLigne[];
  installations: Record<string, SuiviInstallation>;
}

/** Téléchargements en arrière-plan (GET ula/catalogue/travail). */
interface EtatTravail {
  actif: boolean;
  motif?: string;
  total?: number;
  faits?: number;
  deja?: number;
  erreurs?: { id: string; titre?: string; erreur: string }[];
  enCours?: string | null;
  fin?: number | null;
  verification?: { date: number; maj: string[]; erreur: string | null } | null;
  recherche?: boolean;
  misAJour?: { id: string; titre: string; date: number }[];
}

/** Une matière de GET /api/catalogue (serveur de l'outil quiz), pour la progression. */
interface Matiere {
  id?: string;
  quiz: { tentatives?: { nombre?: number } | null }[];
  travaux?: { commences?: number | boolean }[];
}

/** GET ula/soumissions/apercu : ce que le formulaire préremplit pour un cours. */
interface ApercuCours {
  fiche: FicheSoumission;
  generations: Generation[];
  domaines: string[];
}

/** GET ula/soumissions/apercu-liste : pack ou cursus composé depuis un dossier. */
interface ApercuListe {
  contenu: ContenuListe | null;
  ignores: string[];
  problemes: string[];
  avertissements: string[];
}

/** Ce qui part avec une soumission (lib/soumission.ts, manifeste) : selon la sorte. */
interface Manifeste {
  pseudonyme?: string | null;
  licence?: string | null;
  contenu?: ContenuListe | null;
  titres?: Record<string, string>;
  fichiers?: { nom: string; taille: number }[];
  generations?: Generation[];
  declare?: Partial<import('../lib/types').Declaration>;
  [cle: string]: unknown;
}

/** État chez l'administrateur, avec l'analyse et le résultat qu'il a renvoyés. */
interface DistantPublic extends Omit<import('../lib/types').Distant, 'analyse' | 'resultat'> {
  analyse?: { ia?: string; recommandation?: string; resume?: string } | null;
  resultat?: { titre?: string } | null;
}

/** Une soumission telle que le serveur la montre (sans le profil). */
interface SoumissionPublique extends Omit<Soumission, 'profil' | 'distant'> {
  distant: DistantPublic | null;
  manifeste: Manifeste;
}

/** Place d'un bloc de la racine du cursus, pour son ordre (2.14.1). */
interface PlaceBloc {
  premier: boolean;
  dernier: boolean;
}

/* -- Soumissions reçues (administrateur, admin-soumissions.js) ---------------------- */

/** Verdict de l'IA sur une soumission reçue. */
interface AnalyseIa {
  recommandation?: string;
  resume?: string;
  details?: string[];
  note?: number | null;
  ia?: string;
  modele?: string;
  date?: string;
  verifications?: { id: string; etat: string }[];
}
/** Ce qu'une soumission acceptée est devenue (cours généré, pack…). */
interface ResultatRecu {
  titre?: string;
  cours?: string;
}
/** Une soumission reçue, telle que le service de soumission la liste. */
interface SoumissionRecue {
  id: string;
  type?: string;
  etat: string;
  titre?: string;
  domaine?: string;
  pseudonyme?: string;
  recue?: string;
  message?: string | null;
  analyse?: AnalyseIa | null;
  resultat?: ResultatRecu | null;
  /** Ce qui est gardé sur ce poste. */
  local?: {
    telechargee?: boolean;
    analyse?: AnalyseIa | null;
    decision?: Record<string, unknown> | null;
    enCours?: string | null;
    erreur?: { texte?: string } | null;
  };
}
/** Détail d'une soumission reçue (GET ula/admin/soumissions/<id>). */
interface DetailRecu extends SoumissionRecue {
  manifeste?: Manifeste & {
    fiche?: FicheSoumission;
    declarations?: { droits?: boolean; personnel?: boolean };
    verification?: { id: string; etat: string }[];
  };
  taille?: number;
  historique?: { date: string; texte: string }[];
}
/** Réponse d'une décision : ce qui a été fait du contenu accepté. */
interface DecisionRecue {
  decision?: { integration?: { mode?: string; sortie?: string[]; archive?: string } };
}

/* -- Aides de l'accueil partagées (window.ULA_ACCUEIL) ---------------------------- */

/** Champ d'un dialogue (demander). */
interface ChampDialogue {
  nom: string;
  libelle: string;
  valeur?: string | boolean | null;
  choix?: { valeur: string; texte: string }[];
  long?: boolean;
  fichiers?: boolean;
  accept?: string;
  case?: boolean;
}
type SaisieDialogue = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
interface OptionsDialogue {
  titre?: string;
  texte?: string;
  champs?: ChampDialogue[];
  ok?: string;
  danger?: boolean;
  seulementOk?: boolean;
  /** Le bouton OK reste grisé tant qu'elle renvoie faux. */
  valider?: (champs: Record<string, SaisieDialogue>) => boolean;
}
/** Réponses d'un dialogue : texte, case cochée ou fichiers choisis, selon le champ. */
type ReponsesDialogue = Record<string, string | boolean | File[]>;

/** Erreur d'une route de l'API : message et problèmes relevés. */
interface ErreurApi extends Error {
  problemes?: string[];
}

interface AidesAccueil {
  el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    classe?: string | null,
    texte?: string | null,
  ): HTMLElementTagNameMap[K];
  bouton(texte: string, classe: string | null, action: () => unknown): HTMLButtonElement;
  T(cle: string, vars?: Vars): string;
  api<R = unknown>(methode: string, route: string, corps?: unknown): Promise<R>;
  demander<R extends ReponsesDialogue = Record<string, string>>(o: OptionsDialogue): Promise<R | null>;
  afficherErreur(e: ErreurApi): Promise<unknown>;
  dateHeure(iso: string): string;
  duree(ms: number | null | undefined): string;
  resumeGenerations(g: Generation[], court?: boolean): string;
  nomDomaine(id: string): string;
}

/* -- Fenêtre ------------------------------------------------------------------------ */

interface Window {
  /** textes.js */
  ULA_TEXTES?: Textes;
  /** accueil.js : aides reprises par admin-soumissions.js. */
  ULA_ACCUEIL?: AidesAccueil;
  /** admin-soumissions.js : section des soumissions reçues. */
  ULA_ADMIN?: { rendre(main: HTMLElement): void };
  /** charte/assets/cours.js : langue de l'application. */
  ulaLangueCourante?: () => string;
  /** charte/assets/cours.js : volet latéral repliable. */
  charteVoletLateral?: () => void;
  /** Application installée (_outils/app/cadre-pont.js) : hôte du cadre de suivi. */
  cadreSoumission?: { taille(hauteur: number): void; masquer(): void; ouvrir(hash: string): void };
}
