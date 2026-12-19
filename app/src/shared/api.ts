// Contrat entre le processus principal et les fenêtres de l'application (2.15.0).
//
// `IpcCommands` décrit chaque commande (`ipcMain.handle` d'un côté, `ipcRenderer.invoke` de
// l'autre) : ses arguments et sa réponse. `IpcEvents` décrit chaque message envoyé à une
// fenêtre. Les ponts (src/preload) sont typés à partir de ces tables, et les fenêtres utilisent
// `StudiesApi` (window.studies : paramètres, documentation, paramétrage guidé),
// `ChoixLangueApi` (window.choixLangue) et `PropositionApi` (window.proposition).
//
// Les réponses du serveur local des outils (profils, réglages des quiz) sont décrites ici d'après
// son code (_outils/ula/serveur, _outils/quiz/serveur) ; les rares encore notées `unknown` ne
// sont pas lues par les fenêtres.

/* -- Application ----------------------------------------------------------------- */

export type Langue = 'fr' | 'en';

export interface InfoApp {
  nom: string;
  version: string;
  electron: string;
  plateforme: NodeJSPlatform;
  installee: boolean;
  /** Dossier des paramètres (userData). */
  donnees: string;
  /** Dossier des données (catalogue et espaces des profils). */
  racine: string | null;
  /** Dossier des outils en usage. */
  outils: string | null;
  modeDonnees: string | null;
  releases: string;
  versionsOutils: VersionsOutils;
  dossierLocal: string;
  dossierParDefaut: string;
  journaux: string;
  journal: string;
  zoneNotification: boolean;
  intervallesMaj: number[];
}

/** process.platform, sans dépendre des types de Node dans les fenêtres. */
export type NodeJSPlatform =
  'aix' | 'android' | 'darwin' | 'freebsd' | 'haiku' | 'linux' | 'openbsd' | 'sunos' | 'win32' | 'cygwin' | 'netbsd';

/** Outils livrés et copie locale (donnees.ts). */
export interface VersionsOutils {
  livre: ResumeOutils | null;
  local: ResumeOutils | null;
}

export interface ResumeOutils {
  commit: string | undefined;
  cree: string | undefined;
  fichiers: number;
}

export type DossierOuvrable = 'parametres' | 'donnees' | 'outils' | 'local' | 'journaux';

export interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Ecran {
  id: number;
  index: number;
  primary: boolean;
  bounds: Rectangle;
  workArea: Rectangle;
  scaleFactor: number;
}

/* -- Paramètres (parametres.json) ------------------------------------------------------ */

export type Theme = 'system' | 'light' | 'dark';
export type ModeDefilement = 'off' | 'default' | 'smooth';
export type ModeConnexion = 'compte' | 'cle';
export type FournisseurIa = 'claude' | 'codex' | 'gemini';

/** Dernière recherche de mise à jour. */
export interface DerniereRecherche {
  at: string;
  state: string;
  version?: string;
  message?: string;
}

export interface ReglagesMaj {
  autoCheck: boolean;
  /** 30, 60, 180, 360, 720 ou 1440. */
  intervalMinutes: number;
  autoDownload: boolean;
  installOnQuit: boolean;
  showNotes: boolean;
  lastCheck: DerniereRecherche | null;
  lastVersion: string | null;
}

export interface ConnexionIa {
  mode: ModeConnexion;
  /** Clé d'API chiffrée (« enc:… »), jamais envoyée aux fenêtres. */
  cle: string;
}

/** Paramètres tels qu'ils sont enregistrés (processus principal seulement). */
export interface Reglages {
  updates: ReglagesMaj;
  fenetre: { mode: 'agrandie' | 'personnalisee'; bornes: Rectangle };
  affichage: { echelle: number; infobulle: number; theme: Theme; scroll: ModeDefilement };
  arrierePlan: { fermeture: boolean; bulleMontree: boolean };
  donnees: { dossier: string; deplacement: string };
  /** Ancien réglage (versions 1.x, « Studies »). */
  cours: { mode: string; dossier: string };
  claude: ConnexionIa;
  codex: ConnexionIa;
  gemini: ConnexionIa;
  admin: { jeton: string; intervalle: number; vues: string[] };
  synchro: { auto: boolean | null };
  raccourcis: { dossiers: string[] };
  langue: Langue | null;
}

/** Connexion telle que la voient les fenêtres : sans la clé, seulement sa présence. */
export interface ConnexionIaPublique {
  mode: ModeConnexion;
  cleEnregistree: boolean;
}

/** Paramètres envoyés aux fenêtres (reglages.publics()). */
export interface ReglagesPublics extends Omit<Reglages, FournisseurIa> {
  claude: ConnexionIaPublique;
  codex: ConnexionIaPublique;
  gemini: ConnexionIaPublique;
}

type Partiel<T> = { [K in keyof T]?: T[K] extends object ? (T[K] extends unknown[] ? T[K] : Partiel<T[K]>) : T[K] };

/** Modification demandée par une fenêtre : seules certaines clés sont reprises (main.ts). */
export type ModificationReglages = Partiel<Omit<ReglagesPublics, FournisseurIa>> & {
  claude?: { mode: ModeConnexion };
  codex?: { mode: ModeConnexion };
  gemini?: { mode: ModeConnexion };
};

/* -- Dossier des données ------------------------------------------------------------- */

export type ResultatDossier =
  { ok: true; dossier: string; depot?: boolean } | { ok: false; annule?: boolean; message?: string };

/* -- Langue ------------------------------------------------------------------------ */

export interface TextesLangue {
  langue: Langue;
  locale: string;
  langues: { code: Langue; nom: string }[];
  textes: Record<string, string>;
}

/* -- Commandes ------------------------------------------------------------------------- */

/* -- Mises à jour (mises-a-jour.ts) ----------------------------------------------- */

export type EtatMaj =
  'repos' | 'recherche' | 'disponible' | 'a-jour' | 'telechargement' | 'pret' | 'erreur' | 'indisponible';

/** Statut de la recherche de mise à jour, envoyé aux fenêtres à chaque changement. */
export interface StatutMaj {
  etat: EtatMaj;
  version?: string;
  pourcent?: number;
  message?: string;
  /** Essai hors application installée (ULA_MAJ_ESSAI). */
  essai?: boolean;
  /** Date de l'évènement (ISO). */
  a?: string;
  /** Releases lues avec le jeton de GitHub CLI (dépôt privé). */
  viaGh?: boolean;
}

/** Nouveautés à montrer (CHANGELOG, whats-new.ts). */
export interface Nouveautes {
  enAttente: boolean;
  from: string | null;
  to: string;
  sections: { version: string; date: string; body: string }[];
}

/* -- Raccourcis (raccourcis.ts) ------------------------------------------------------ */

export type EtatRaccourci = 'missing' | 'ok' | 'other-name' | 'outdated' | 'broken' | 'foreign';

/** Un emplacement (Bureau, menu Démarrer, dossier choisi) et le raccourci qu'on y trouve. */
export interface EmplacementRaccourci {
  id: string;
  label: string;
  choisi: boolean;
  dir: string;
  dirExiste: boolean;
  status: EtatRaccourci;
  file: string | null;
  name: string | null;
  fichier: string;
  currentTarget: string | null;
  others: string[];
  action: 'create' | 'repair' | 'replace' | 'none';
  removable: boolean;
}

export interface StatutRaccourcis {
  supported: boolean;
  packaged: boolean;
  plateforme?: NodeJSPlatform;
  appImage?: boolean | null;
  locations: EmplacementRaccourci[];
}

export interface OperationRaccourci {
  outcome: 'already' | 'conflict' | 'created' | 'repaired' | 'replaced' | 'missing' | 'refused' | 'removed';
  before: EmplacementRaccourci;
  location: EmplacementRaccourci;
}

/* -- Synchronisation du dossier des données (synchro.ts, synchro-git.ts) ------------- */

/** Ce que voit l'utilisateur d'une synchronisation (paramètres, barre des pages). */
export type EtatSynchro =
  'a-jour' | 'synchronise' | 'hors-ligne' | 'connexion' | 'manuel' | 'bloque' | 'indisponible' | 'erreur';
export type ModeSynchro = 'progression' | 'tout';

export interface Conflit {
  chemin: string;
  regle: string;
  copie?: string;
}

/** Résultat d'un cycle de synchronisation. */
export interface ResultatCycle {
  etat: EtatSynchro;
  message: string;
  commits: number;
  envoyes: number;
  recus: string[];
  conflits: Conflit[];
  ignores: string[];
  /** Date de fin (ISO). */
  a: string;
  avertissement?: string;
}

export type RaisonSynchro = 'lancement' | 'periodique' | 'reveil' | 'fermeture' | 'manuel';

/** Dernier cycle : un résultat complet, ou une synchronisation impossible. */
export type DernierCycle =
  | (ResultatCycle & { raison: RaisonSynchro })
  | { etat: 'indisponible' | 'erreur'; message: string; a: string; recus: string[]; conflits: Conflit[] };

export interface StatutSynchro {
  /** Le dossier des données suit un dépôt distant : la synchronisation est proposée. */
  visible: boolean;
  git: string | null;
  depot: boolean;
  raison: string | null;
  branche: string | null;
  distant: string | null;
  adresse: string | null;
  mode: ModeSynchro | null;
  auto: boolean | null;
  intervalle: number;
  enCours: boolean;
  dernier: DernierCycle | null;
}

export type ChoixProposition = 'activer' | 'non' | 'plus-tard';

/** Réponse de 'proposition:infos'. */
export interface InfosProposition {
  adresse: string | undefined;
  distant: string;
  branche: string | undefined;
  mode: ModeSynchro;
  langue: Langue;
  textes: Record<string, string>;
}

/* -- Assistants (claude.ts, ia.ts) ------------------------------------------------- */

/** Vérification d'une clé d'API auprès de l'éditeur (null : impossible de conclure). */
export interface TestCle {
  valide: boolean | null;
  message?: string;
}

export type ResultatCle = { ok: true; supprimee: true } | { ok: true; avertissement: string | null };

export interface CompteClaude {
  connecte: boolean;
  methode?: string | null;
  email?: string | null;
  abonnement?: string | null;
  erreur?: string | null;
}

export interface StatutClaude {
  mode: ModeConnexion;
  claudeCode: { executable: string; version: string } | null;
  compte: CompteClaude | null;
  cleEnregistree: boolean;
  cleLisible: boolean;
  chiffrementDisponible: boolean;
  /** Clé appliquée au serveur en cours (elle ne change qu'au redémarrage). */
  cleActive: boolean;
  liens: { installation: string; cles: string };
}

/** ChatGPT (Codex CLI) ou Gemini (Gemini CLI) : l'outil et le compte viennent du serveur local. */
export interface StatutIa {
  fournisseur: Exclude<FournisseurIa, 'claude'>;
  mode: ModeConnexion;
  cleEnregistree: boolean;
  cleLisible: boolean;
  chiffrementDisponible: boolean;
  cleActive: boolean;
  outil?: { version: string; executable: string } | null;
  erreur?: string | null;
  compte?: { connecte: boolean; methode?: string | null; email?: string | null } | null;
  /** Serveur local injoignable : son message. */
  serveur?: string;
}

/* -- Quiz (serveur local : _outils/quiz/serveur, etatServeur et lib/reglages.js) ------- */

export interface ReglageUsage {
  modele: string;
  effort: string;
}

/** Réglages du serveur des quiz (_outils/quiz/reglages.json). */
export interface ReglagesQuiz {
  port: number;
  fournisseur: FournisseurIa;
  ordre: FournisseurIa[];
  claude: { executable: string };
  codex: { executable: string; modele: string };
  gemini: { executable: string; modele: string };
  usages: Record<string, ReglageUsage>;
}

/** Réponse de 'quiz:etat' (la partie dont se servent les paramètres). */
export interface EtatQuiz {
  claude: { disponible: true; executable: string; version: string } | { disponible: false; erreur: string };
  assistant?: {
    fournisseur: FournisseurIa;
    nom: string;
    outil: string;
    disponible: boolean;
    version: string | null;
    executable: string | null;
    erreur: string | null;
  };
  executeurs: Record<string, string | null>;
  reglages: ReglagesQuiz;
  usages: Record<string, { libelle: string; description: string }>;
  modeles: { id: string; libelle: string }[];
  efforts: string[];
  quota: { unifiedWindows?: Record<string, { utilization: number } | undefined> } | null;
}

/** Modification des réglages des quiz : seules les clés données changent. */
export type ModificationQuiz = Partial<Omit<ReglagesQuiz, 'codex' | 'gemini'>> & {
  codex?: Partial<ReglagesQuiz['codex']>;
  gemini?: Partial<ReglagesQuiz['gemini']>;
};

/** IA prêtes à répondre ('quiz:ia'). */
export interface IaConnectees {
  ia: { fournisseur: FournisseurIa; nom: string; outil: string; ok: boolean; raison?: string }[];
}

/* -- Soumissions reçues (admin-soumissions.ts) --------------------------------------- */

/** Dernier relevé du service de soumission. */
export interface ReleveSoumissions {
  date: string;
  recues: number | null;
  nouvelles: number;
  erreur: string | null;
}

export interface StatutAdmin {
  configure: boolean;
  service: string;
  intervalle: number;
  intervalles: number[];
  derniere: ReleveSoumissions | null;
}

/* -- Documentation intégrée (documentation.ts) ------------------------------------ */

export interface DocGroupe {
  id: string;
  titre: string;
  pages: { id: string; titre: string }[];
}

export interface DocPage {
  id: string;
  markdown: string;
}

export interface DocResultat {
  id: string;
  titre: string;
  groupe: string;
  extrait: string;
  score: number;
}

/* -- Profils (serveur local, extension ula : _outils/ula/serveur/extension.js) ------- */

export interface ProfilResume {
  nom: string;
  /** Date de création (AAAA-MM-JJ), si connue. */
  cree: string | null;
}

/** Réponse de 'profils:etat', 'profils:choisir' et 'profils:renommer' (la liste des cours en plus). */
export interface EtatProfils {
  racine: string;
  source: boolean;
  /** Nom de la session de l'ordinateur, proposé pour un premier profil. */
  session: string;
  profils: ProfilResume[];
  profil: string | null;
  cours: unknown[];
}

/** Cursus exemple du catalogue ('profils:cursus'). */
export interface CursusExemple {
  id: string;
  titre: string;
  description?: string;
  /** Nombre de cours. */
  nombre: number;
}

/** Ce qu'a fait le cursus exemple choisi à la création d'un profil. */
export type CompteRenduCursus =
  | { erreur: string }
  | {
      erreur?: undefined;
      cursus: string;
      titre: string;
      dossiers: string[];
      cours: number;
      aTelecharger: number;
      telechargement: boolean;
    };

export interface ResultatCreationProfil extends EtatProfils {
  cursusExemple: CompteRenduCursus | null;
}

/** Réponse de 'langue:infos' (choix-langue.ts). */
export interface InfosChoixLangue {
  langues: { code: Langue; nom: string }[];
  proposee: Langue;
}

/** Commande : [arguments], réponse. */
export interface IpcCommands {
  'app:info': [[], InfoApp];
  'app:redemarrer': [[], void];
  'app:ouvrir-dossier': [[quoi: DossierOuvrable], string | false];
  'app:ouvrir-releases': [[], void];
  'app:ouvrir-journal': [[], string];
  'app:signaler': [[], boolean];

  'reglages:lire': [[], ReglagesPublics];
  'reglages:modifier': [[partiel: ModificationReglages], ReglagesPublics];
  'fenetre:ecrans': [[], Ecran[]];
  'fenetre:bornes': [[], Rectangle | null];

  'donnees:choisir': [[], ResultatDossier];
  'donnees:defaut': [[], ResultatDossier];
  'donnees:deplacer': [[], ResultatDossier];

  'profils:etat': [[], EtatProfils];
  'profils:choisir': [[nom: string], EtatProfils];
  'profils:creer': [[nom: string, cursus: string | null, telecharger: boolean], ResultatCreationProfil];
  'profils:cursus': [[], CursusExemple[]];
  'profils:renommer': [[ancien: string, nouveau: string], EtatProfils];

  'raccourcis:statut': [[], StatutRaccourcis];
  'raccourcis:creer': [[id: string, options?: { confirmReplace?: boolean }], OperationRaccourci];
  'raccourcis:supprimer': [[id: string], OperationRaccourci];
  'raccourcis:afficher': [[id: string], true];
  'raccourcis:choisir': [[], OperationRaccourci | { outcome: 'canceled' }];
  'raccourcis:oublier': [[id: string], true];

  'claude:statut': [[], StatutClaude];
  'claude:connecter': [[], { ok: true }];
  'claude:deconnecter': [[], { ok: true }];
  'claude:cle': [[valeur: string], ResultatCle];
  'claude:lien': [[nom: string], void];

  'ia:statut': [[f: Exclude<FournisseurIa, 'claude'>], StatutIa];
  'ia:connecter': [[f: Exclude<FournisseurIa, 'claude'>], unknown];
  'ia:deconnecter': [[f: Exclude<FournisseurIa, 'claude'>], unknown];
  'ia:cle': [[f: Exclude<FournisseurIa, 'claude'>, valeur: string], ResultatCle];
  'ia:lien': [[f: Exclude<FournisseurIa, 'claude'>, nom: string], void];

  'quiz:etat': [[], EtatQuiz];
  'quiz:reglages': [[reglages: ModificationQuiz], ReglagesQuiz];
  'quiz:tester': [[usage: string], { ok: true; texte: string; modele: string; duree: number }];
  'quiz:ia': [[], IaConnectees];

  'admin:statut': [[], StatutAdmin];
  'admin:jeton': [[valeur: string], { ok: true; supprime?: true }];
  'admin:ouvrir': [[], boolean];
  'admin:intervalle': [[minutes: number], StatutAdmin];
  'admin:verifier': [[], StatutAdmin];

  'synchro:statut': [[], StatutSynchro];
  'synchro:maintenant': [[], DernierCycle];
  'synchro:auto': [[valeur: boolean], StatutSynchro];

  'i18n:textes': [[], TextesLangue];
  'i18n:definir': [[code: Langue], Langue];

  'aide:documentation': [[page?: string], void];
  'aide:guide': [[], void];
  'aide:parametres': [[section?: string], void];
  'aide:fermer': [[], void];

  'doc:sommaire': [[], DocGroupe[]];
  'doc:page': [[id: string], DocPage];
  'doc:chercher': [[texte: string], DocResultat[]];
  'doc:lien': [[url: string], void];

  'maj:verifier': [[], StatutMaj];
  'maj:statut': [[], StatutMaj];
  'maj:installer': [[], boolean];
  'maj:telecharger': [[], boolean];
  'maj:nouveautes': [[], Nouveautes];

  // Fenêtre de choix de la langue (choix-langue.ts)
  'langue:infos': [[], InfosChoixLangue | null];
  'langue:choisir': [[code: Langue], void];
  'langue:taille': [[hauteur: number], void];

  // Proposition de synchronisation automatique (synchro.ts)
  'proposition:infos': [[], InfosProposition | null];
  'proposition:repondre': [[choix: ChoixProposition], void];
  'proposition:taille': [[hauteur: number], void];
}

export type IpcChannel = keyof IpcCommands;
export type IpcArgs<K extends IpcChannel> = IpcCommands[K][0];
export type IpcResult<K extends IpcChannel> = IpcCommands[K][1];

/** Messages du processus principal vers une fenêtre. */
export interface IpcEvents {
  'maj:statut': StatutMaj;
  'synchro:statut': StatutSynchro;
  'i18n:changee': Langue;
  'doc:aller': string;
  'parametres:section': string;
  /** Envoyé au paramétrage guidé déjà ouvert (parametres-integres.ts), qui ne l'écoute pas. */
  'guide:aller': string;
}

/* -- API des fenêtres ------------------------------------------------------------------ */

type Commande<K extends IpcChannel> = (...args: IpcArgs<K>) => Promise<IpcResult<K>>;
type Abonnement<E extends keyof IpcEvents> = (rappel: (valeur: IpcEvents[E]) => void) => () => void;

/** window.studies : paramètres, documentation et paramétrage guidé (preload/parametres). */
export interface StudiesApi {
  info: Commande<'app:info'>;
  redemarrer: Commande<'app:redemarrer'>;
  ouvrirDossier: Commande<'app:ouvrir-dossier'>;
  ouvrirReleases: Commande<'app:ouvrir-releases'>;
  ouvrirJournal: Commande<'app:ouvrir-journal'>;
  signaler: Commande<'app:signaler'>;

  reglages: Commande<'reglages:lire'>;
  modifier: Commande<'reglages:modifier'>;
  ecrans: Commande<'fenetre:ecrans'>;
  bornesActuelles: Commande<'fenetre:bornes'>;

  donnees: {
    choisir: Commande<'donnees:choisir'>;
    defaut: Commande<'donnees:defaut'>;
    deplacer: Commande<'donnees:deplacer'>;
  };
  profils: {
    etat: Commande<'profils:etat'>;
    choisir: Commande<'profils:choisir'>;
    creer: Commande<'profils:creer'>;
    cursus: Commande<'profils:cursus'>;
    renommer: Commande<'profils:renommer'>;
  };
  raccourcis: {
    statut: Commande<'raccourcis:statut'>;
    creer: Commande<'raccourcis:creer'>;
    supprimer: Commande<'raccourcis:supprimer'>;
    afficher: Commande<'raccourcis:afficher'>;
    choisir: Commande<'raccourcis:choisir'>;
    oublier: Commande<'raccourcis:oublier'>;
  };
  claude: {
    statut: Commande<'claude:statut'>;
    connecter: Commande<'claude:connecter'>;
    deconnecter: Commande<'claude:deconnecter'>;
    enregistrerCle: Commande<'claude:cle'>;
    lien: Commande<'claude:lien'>;
  };
  /** ChatGPT (« codex ») et Gemini (« gemini »). */
  ia: {
    statut: Commande<'ia:statut'>;
    connecter: Commande<'ia:connecter'>;
    deconnecter: Commande<'ia:deconnecter'>;
    enregistrerCle: Commande<'ia:cle'>;
    lien: Commande<'ia:lien'>;
  };
  quiz: {
    etat: Commande<'quiz:etat'>;
    reglages: Commande<'quiz:reglages'>;
    tester: Commande<'quiz:tester'>;
    ia: Commande<'quiz:ia'>;
  };
  /** Soumissions reçues : jeton d'administration du service de soumission. */
  admin: {
    statut: Commande<'admin:statut'>;
    enregistrerJeton: Commande<'admin:jeton'>;
    ouvrir: Commande<'admin:ouvrir'>;
    intervalle: Commande<'admin:intervalle'>;
    verifier: Commande<'admin:verifier'>;
  };
  maj: {
    verifier: Commande<'maj:verifier'>;
    statut: Commande<'maj:statut'>;
    installer: Commande<'maj:installer'>;
    telecharger: Commande<'maj:telecharger'>;
    nouveautes: Commande<'maj:nouveautes'>;
    surStatut: Abonnement<'maj:statut'>;
  };
  synchro: {
    statut: Commande<'synchro:statut'>;
    maintenant: Commande<'synchro:maintenant'>;
    auto: Commande<'synchro:auto'>;
    surStatut: Abonnement<'synchro:statut'>;
  };
  /** Langue de l'interface : dictionnaire de la langue en usage, choix. */
  i18n: {
    textes: Commande<'i18n:textes'>;
    definir: Commande<'i18n:definir'>;
    surChangement: Abonnement<'i18n:changee'>;
  };
  /** Documentation et paramétrage guidé. */
  aide: {
    documentation: Commande<'aide:documentation'>;
    guide: Commande<'aide:guide'>;
    parametres: Commande<'aide:parametres'>;
    fermer: Commande<'aide:fermer'>;
  };
  /** Pages de la documentation (documentation.ts). */
  doc: {
    sommaire: Commande<'doc:sommaire'>;
    page: Commande<'doc:page'>;
    chercher: Commande<'doc:chercher'>;
    lien: Commande<'doc:lien'>;
    surAller: Abonnement<'doc:aller'>;
  };
  surSection: Abonnement<'parametres:section'>;
}

/** window.choixLangue : fenêtre de choix de la langue (preload/langue). */
export interface ChoixLangueApi {
  infos: Commande<'langue:infos'>;
  choisir: Commande<'langue:choisir'>;
  taille: Commande<'langue:taille'>;
}

/** window.proposition : proposition de synchronisation automatique (preload/proposition). */
export interface PropositionApi {
  infos: Commande<'proposition:infos'>;
  repondre: Commande<'proposition:repondre'>;
  taille: Commande<'proposition:taille'>;
}
