// Types partagés des données ula (catalogue, profils, cursus), pour lib/ et serveur/.

/** Fiche d'un cours du catalogue (explore/<domaine>/<cours>/ula-cours.json). */
export interface FicheCours {
  id?: string;
  titre: string;
  domaine?: string;
  niveau?: string;
  origine?: string;
  teinte?: string;
  ue?: string;
  description?: string;
  [cle: string]: unknown;
}

/** Un cours présent dans explore/. */
export interface Cours {
  id: string;
  domaine: string;
  /** « explore/<domaine>/<id> » */
  chemin: string;
  fiche: FicheCours;
}

/** Fiche d'un profil (<profil>/ula-profil.json). */
export interface FicheProfil {
  format?: string;
  nom?: string;
  cree?: string;
  /** Ordre des dossiers de la racine de l'espace sur l'accueil (2.14.1). */
  blockOrder?: string[];
  [cle: string]: unknown;
}

/** Un profil de la racine. */
export interface Profil {
  nom: string;
  /** Dossier absolu de l'espace. */
  dossier: string;
  fiche: FicheProfil;
}

/** Nœud de l'arbre du cursus d'un profil. */
export interface NoeudCursus {
  nom: string;
  /** Chemin relatif à la racine, en « / ». */
  chemin: string;
  type: 'profil' | 'dossier' | 'lien' | 'perso';
  enfants: NoeudCursus[];
  /** Lien : identifiant du cours du catalogue et date d'ajout. */
  cours?: string;
  ajoute?: string | null;
  /** Fichiers rangés directement dans le dossier. */
  fichiers?: number;
  /** Dossier replié (sans cours) : nombre de sous-dossiers. */
  sousDossiers?: number;
}

/** Lien d'un profil vers un cours du catalogue. */
export interface Lien {
  cours: string;
  chemin: string;
}

/** Un cours de catalogue.json (release « catalogue »). */
export interface CoursCatalogue {
  id: string;
  domaine: string;
  titre: string;
  niveau?: string;
  origine?: string;
  description?: string;
  teinte?: string;
  version: string;
  taille: number;
  fichiers?: number;
  empreinte: string;
  archive: string;
}

/** Un pack (explore/packs/<id>.json, ula-pack-1, ou déduit des niveaux d'étude). */
export interface Pack {
  format?: string;
  id: string;
  titre: string;
  niveau?: string;
  court?: string;
  /** Dossier proposé dans le cursus (L1…). */
  dossier?: string;
  origine?: string;
  description?: string;
  cours: string[];
}

/** Un cursus exemple (explore/cursus/<id>.json, ula-cursus-1) : des packs rangés en dossiers. */
export interface CursusExemple {
  format?: string;
  id: string;
  titre: string;
  origine?: string;
  description?: string;
  packs: { pack: string; dossier: string }[];
}

/** catalogue.json */
export interface Catalogue {
  format: string;
  genere?: string;
  cours: CoursCatalogue[];
  packs?: Pack[];
  cursus?: CursusExemple[];
}

/** État d'un cours ou d'un pack sur ce poste. */
export type EtatCours = 'absent' | 'installe' | 'maj' | 'source' | 'partiel';

/* -- Soumissions (soumission.ts, envoi.ts, admin.ts) ------------------------------- */

/** ula-pack.json (ula-pack-1) ou ula-cursus.json (ula-cursus-1) composé. */
export interface ContenuListe {
  format: string;
  titre: string;
  description: string;
  origine: string;
  dossier?: string;
  cours?: string[];
  packs?: { titre: string; dossier: string; cours: string[] }[];
}

export type SorteSoumission = 'cours' | 'pack' | 'cursus' | 'sources';

export type EtatSoumission =
  | 'brouillon'
  | 'verification'
  | 'correction'
  | 'suspendue'
  | 'prete'
  | 'envoi'
  | 'envoyee'
  | 'recue'
  | 'analyse'
  | 'acceptee'
  | 'refusee'
  | 'annulee';

export type EtatEtape = 'attente' | 'en_cours' | 'ok' | 'avertissement' | 'echec' | 'non_faite';

/** Une étape de la vérification locale. */
export interface Etape {
  id: string;
  libelle: string;
  etat: EtatEtape;
  detail: string[];
  debut: string | null;
  fin: string | null;
}

/** Un événement de l'historique d'une soumission. */
export interface Evenement {
  date: string;
  type: string;
  texte: string;
  detail?: unknown;
}

/** Fiche envoyée : celle du cours, du pack ou du cursus, ou la description des sources. */
export interface FicheSoumission {
  titre: string;
  domaine?: string;
  niveau?: string;
  origine?: string;
  description?: string;
  dossier?: string;
  [cle: string]: unknown;
}

/** Ce que l'utilisateur déclare de la génération d'un cours. */
export interface Declaration {
  outil: string;
  modele: string;
  effort: string;
  duree: string;
  ressources: string;
  notes: string;
}

/** Une génération mesurée par l'application (ula-generation.json). */
export interface Generation {
  fichier?: string;
  date?: string;
  fournisseur?: string;
  modele?: string | null;
  effort?: string | null;
  dureeMs?: number;
  cout?: number | null;
  /** Ce que l'étudiant a demandé (sujet, types, nombre…), selon l'outil. */
  demande?: Record<string, unknown>;
  /** Chemins relatifs à la racine. */
  ressources?: string[];
  [cle: string]: unknown;
}

/** État chez l'administrateur (service de soumission). */
export interface Distant {
  id: string;
  jeton: string;
  etat: string;
  recue?: string;
  verifie: string;
  message?: string | null;
  analyse?: unknown;
  resultat?: unknown;
}

/** <racine>/soumissions/<id>/soumission.json */
export interface Soumission {
  format: string;
  type: SorteSoumission;
  id: string;
  cree: string;
  maj: string | null;
  /** Local seulement, jamais envoyés : profil et chemin du cours. */
  profil: string;
  chemin: string | null;
  fiche: FicheSoumission;
  pseudonyme: string;
  licence: string | null;
  metadonnees: { declare: Declaration; generations: Generation[] };
  etat: EtatSoumission;
  etapes: Etape[];
  suspension: { raison: string; problemes: string[] } | null;
  distant: Distant | null;
  cadre: boolean;
  historique: Evenement[];
  /** Pack ou cursus : contenu composé et titres des cours. */
  contenu?: ContenuListe;
  titres?: Record<string, string>;
  /** Sources : déclarations et fichiers. */
  declarations?: { droits: boolean; personnel: boolean };
  fichiers?: { nom: string; taille: number }[];
  archive?: { taille: number; fichiers: number; sha256: string };
  erreurEnvoi?: string | null;
  correction?: { debut: string; fin?: string; journal: string[]; modele?: string | null; fournisseur?: string | null };
}
