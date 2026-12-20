// Espace de noms window.QuizApp, partagé par les scripts de assets/js/ (chargés dans l'ordre
// par quiz.js) et complété par l'atelier (_outils/atelier/assets/) : chaque module y range ce
// qu'il offre aux suivants. Ce fichier décrit ce contrat, et les données qu'ils se passent.

/* Données de la page ------------------------------------------------------------------- */

/** Lien « revoir » d'une question vers une section du cours. */
interface Revoir {
  texte?: string;
  lien?: string;
}

/** Question du bloc de données de la page ; les champs propres à chaque type sont plus bas. */
interface Question {
  id: string;
  type: string;
  theme?: string;
  difficulte?: number;
  /** HTML. */
  enonce?: string;
  explication?: string;
  indices?: string[];
  revoir?: Revoir | null;
  melanger?: boolean;
  /** Consigne propre à la question (sinon celle du type). */
  consigne?: string;
}
interface QuestionQcm extends Question {
  choix: string[];
  reponse: number;
}
interface QuestionQcmMulti extends Question {
  choix: string[];
  reponses: number[];
}
interface QuestionVraiFaux extends Question {
  reponse: boolean;
}
interface QuestionCourte extends Question {
  reponses: string[];
  casse?: boolean;
  accents?: boolean;
}
interface QuestionNumerique extends Question {
  reponse: number;
  tolerance?: number;
  unite?: string;
}
/** Trou à choisir dans une liste, ou à remplir. */
interface Trou {
  choix?: string[];
  reponse?: number;
  reponses: string[];
  melanger?: boolean;
  casse?: boolean;
  accents?: boolean;
}
interface QuestionTrous extends Question {
  /** Texte avec {{0}}, {{1}}… à la place des trous. */
  texte: string;
  code?: boolean;
  trous: Trou[];
  casse?: boolean;
  accents?: boolean;
}
interface QuestionAssociation extends Question {
  paires: [string, string][];
  intrus?: string[];
}
interface QuestionOrdre extends Question {
  elements: string[];
}
interface QuestionOuverte extends Question {
  reponse_modele?: string;
  criteres?: string[];
}
/** Test d'une question de code : entrée standard et sortie attendue. */
interface TestCode {
  nom?: string;
  entree?: string;
  sortie?: string;
}
interface QuestionCode extends Question {
  langage: string;
  depart?: string;
  lignes?: number;
  solution?: string;
  harnais?: string;
  tests?: TestCode[];
  entree?: string;
  sortie?: string;
  /** SQL : jeu de données (clé de DonneesQuiz.jeux). */
  jeu?: string;
  /** SQL : noms des colonnes comparés. */
  colonnes?: boolean;
  /** SQL : ordre des lignes comparé. */
  ordre?: boolean;
  [cle: string]: unknown;
}

/** Jeu de données SQL d'un quiz. */
interface JeuSql {
  script: string;
  titre?: string;
  description?: string;
  [cle: string]: unknown;
}

/** Bloc de données de la page (script#quiz-donnees). */
interface DonneesQuiz {
  id: string;
  questions: Question[];
  melanger?: boolean;
  penalite_indice?: number;
  jeux?: Record<string, JeuSql>;
  [cle: string]: unknown;
}

/* Types de questions (types.js, code.js, atelier) ------------------------------------------ */

/** Ce que le type garde d'une question pour la tentative (ordre tiré au sort…). */
interface EtatQuestion {
  ordre?: number[];
  ordres?: Record<number, number[]>;
  lignes?: number[];
  executions?: number;
  [cle: string]: unknown;
}

/** Zone de réponse construite par rendre(). */
interface Widget<V = unknown> {
  lire(): V | null;
  verrouiller(): void;
  corriger(v: V | null): void;
  choisir?(pos: number): void;
  focus?: HTMLElement | null;
}

/** Résultat d'un test d'une question de code. */
interface ResultatTest {
  nom: string;
  entree: string;
  attendu?: string;
  obtenu: string;
  erreur: string;
  ok: boolean;
}

/** Rapport de correction : « sql », « tests », « indisponible » (code.js) ou d'un autre outil (A.rapports). */
interface RapportCorrection {
  type: string;
  message?: string;
  obtenu?: ResultatSql;
  attendu?: ResultatSql;
  compilation?: string;
  tests?: ResultatTest[];
  [cle: string]: unknown;
}

/** Score d'une réponse, et rapport de correction (type code, atelier). */
interface Notation {
  score: number | null;
  rapport: RapportCorrection | null;
}

/** Un type de question ; V : forme de la réponse. */
interface TypeQuestion<Q extends Question = Question, V = unknown> {
  consigne?(q: Q): string;
  rendre(q: Q, zone: HTMLElement, etat: EtatQuestion, ancienne: V | null | undefined): Widget<V>;
  /** Score entre 0 et 1, ou null (auto-évaluation). */
  noter?(q: Q, v: V | null): number | null;
  /** Correction qui attend (exécution du code). */
  evaluer?(q: Q, v: V | null): Promise<Notation>;
  /** HTML. */
  resume(q: Q, v: V | null): string | null;
  /** HTML. */
  solution(q: Q): string | undefined;
  acceptees?(q: Q): string[];
  /** Description textuelle pour l'IA, dans l'ordre affiché. */
  details?(q: Q, etat?: EtatQuestion): string;
  resumeTexte?(q: Q, v: V, etat: EtatQuestion | undefined): string | null;
  /** Afficher la réponse attendue quand c'est faux. */
  attendu?: boolean;
  /** Réponse modèle fournie par le type lui-même (l'atelier). */
  blocModele?(q: Q): HTMLElement;
}

/** Table des types : ceux de types.js, « code » (code.js) et ceux de l'atelier. */
interface TypesQuestions {
  [type: string]: TypeQuestion;
}

/* Session, tentative --------------------------------------------------------------------- */

/** Message d'une conversation avec l'IA. */
interface MessageIa {
  /** etudiant, claude (l'IA, quelle qu'elle soit) ou note. */
  role: string;
  texte: string;
  date?: string;
  modele?: string | null;
  [cle: string]: unknown;
}
/** Conversation avec l'IA (une par question, plus la générale). */
interface ConversationIa {
  session?: string | null;
  messages: MessageIa[];
  /** IA qui a tenu la conversation. */
  fournisseur?: string | null;
  /** Réponse et correction de la question au dernier message (contexte à redonner s'il change). */
  etatQuestion?: string | null;
  [cle: string]: unknown;
}

/** Question telle qu'on la décrit à l'IA (Quiz.contexteQuestion). */
interface ContexteQuestion {
  numero: number;
  total: number;
  type: string;
  theme?: string;
  difficulte?: number;
  enonce: string;
  details: string;
  reponse: string | null;
  corrigee: boolean;
  score: number | null;
  solution: string;
  explication: string;
  indices_vus: string[];
  revoir: Revoir | null;
}

/** Contexte envoyé à l'IA avec chaque message. */
interface ContexteIa {
  quiz?: { titre: string; matiere: string; niveau: string };
  mode?: string | null;
  question?: ContexteQuestion;
  /** Résumé de la tentative (questions sur le bilan). */
  tentative?: string;
  [cle: string]: unknown;
}

/** Conversation ouverte dans le panneau (claude.js, ouvrir()). */
interface OptionsConversation {
  titre?: string;
  sousTitre?: string;
  /** Modifiée sur place (elle vit dans la session du quiz). */
  conversation: ConversationIa;
  contexte?: () => ContexteIa;
  suggestions?: SuggestionIa[] | (() => SuggestionIa[]);
  /** Après chaque échange (sauvegarde de la progression). */
  surMaj?: () => void;
  /** Route du serveur (défaut « claude/aide » ; l'atelier : « atelier/aide »). */
  route?: string;
  /** Demande copiée pour claude.ai sans serveur. */
  texteHorsLigne?: (texte: string) => string;
  accueil?: string;
  messageInitial?: string;
}

/** QuizApp.claude (claude.js). */
interface ClaudeQuiz {
  ouvrir(options: OptionsConversation): void;
  fermer(): void;
  estOuvert(): boolean;
  rafraichir(): void;
  courant(): OptionsConversation | null;
}

/** Réglages de la session. */
interface ReglagesSession {
  mode: string;
  melanger: boolean;
  nombre: number;
  themes: string[] | null;
  types: string[] | null;
}

/** Correction d'une question ouverte par l'IA. */
interface CorrectionIa {
  note: number;
  commentaire: string;
  points_manquants: string[];
  modele?: string | null;
  [cle: string]: unknown;
}

/** Bilan détaillé d'une tentative par l'IA. */
interface EvaluationIa {
  texte: string;
  modele?: string | null;
  date?: string;
  session?: string | null;
  [cle: string]: unknown;
}

/** Session en cours : sérialisable, archivée telle quelle (moteur.js). */
interface SessionQuiz {
  id: string;
  statut: string;
  mode: string;
  reglages: ReglagesSession;
  ordre: string[];
  index: number;
  etats: Record<string, EtatQuestion>;
  reponses: Record<string, unknown>;
  scores: Record<string, number | null>;
  valide: Record<string, boolean>;
  rapports: Record<string, RapportCorrection>;
  corrections: Record<string, CorrectionIa>;
  indices: Record<string, number>;
  temps: Record<string, number>;
  conversations: Record<string, ConversationIa>;
  debut: string;
  fin: string | null;
  evaluation: EvaluationIa | null;
  fichier?: string | null;
}

/** Score d'une tentative. */
interface ScoreQuiz {
  nb: number;
  justes: number;
  partielles: number;
  fausses: number;
  sans_reponse: number;
  a_evaluer: number;
  somme: number;
  ratio: number;
  pourcent: number;
  note20: number;
}

/** Question telle que la tentative l'archive. */
interface DetailQuestion {
  id: string;
  type: string;
  theme: string | null;
  difficulte: number | null;
  enonce: string;
  reponse: unknown;
  reponse_texte: string | null;
  attendu_texte: string;
  acceptees: string[] | undefined;
  repondue: boolean;
  corrigee: boolean;
  score: number | null;
  indices_vus: number;
  indices_total: number;
  duree_ms: number;
  executions: number | undefined;
  rapport: string | undefined;
  correction_claude: CorrectionIa | undefined;
  aide: { role: string; texte: string; date?: string }[] | undefined;
}

/** Tentative archivée (serveur : quiz_results/, navigateur : localStorage). */
interface Tentative {
  format: string;
  id: string;
  statut: string;
  quiz: { id: string; titre: string; matiere: string; niveau: string; page: string };
  debut: string;
  fin: string | null;
  duree_ms: number;
  mode: string;
  reglages: ReglagesSession;
  score: ScoreQuiz;
  questions: DetailQuestion[];
  evaluation: EvaluationIa | null;
  session: SessionQuiz;
  enregistre?: string;
}

/** Tentative résumée (listes, historique). */
interface ResumeTentative {
  id: string;
  statut: string;
  debut: string;
  maj?: string;
  duree_ms: number;
  mode: string;
  score: ScoreQuiz | null;
  nb: number;
  repondues: number;
  position: number | null;
  evaluation: boolean;
  locale?: boolean;
  fichier?: string;
  [cle: string]: unknown;
}

/* Modules ------------------------------------------------------------------------------- */

/** QuizApp.outils (outils.js). */
interface OutilsQuiz {
  el<K extends keyof HTMLElementTagNameMap>(
    balise: K,
    classe?: string | null,
    texte?: unknown,
  ): HTMLElementTagNameMap[K];
  el(balise: string, classe?: string | null, texte?: unknown): HTMLElement;
  html<K extends keyof HTMLElementTagNameMap>(
    balise: K,
    classe?: string | null,
    code?: unknown,
  ): HTMLElementTagNameMap[K];
  bouton(
    texte: string | null,
    classe?: string | null,
    action?: ((e: MouseEvent) => void) | null,
    icone?: string,
  ): HTMLButtonElement;
  echapper(t: unknown): string;
  indices(n: number): number[];
  melanger<T>(t: T[]): T[];
  sansAccents(t: string): string;
  normaliser(s: unknown, casse?: boolean, accents?: boolean): string;
  pourcent(x: number | null | undefined): number;
  chrono(ms: number | null | undefined): string;
  duree(ms: number | null | undefined): string;
  horodatage(d?: Date): string;
  dateLisible(iso: string | null | undefined, avecHeure?: boolean): string;
  uuid(): string;
  insecables(zone: Node): void;
  enrichir(zone: HTMLElement): void;
  texteDe(code: unknown): string;
  lireMemoire<T = unknown>(cle: string): T | null;
  ecrireMemoire(cle: string, valeur: unknown): boolean;
  supprimerMemoire(cle: string): void;
  copier(texte: string): Promise<void>;
  telecharger(nom: string, contenu: string, type?: string): void;
  icone(nom: string): string;
  notifier(texte: string, type?: string): void;
}

/** Réponse de /api/etat. */
interface EtatServeur {
  app: string;
  version: string;
  racine: string;
  outils: string;
  profil: unknown;
  claude: { disponible: boolean; executable?: string; version?: string; erreur?: string };
  assistant?: {
    fournisseur: string;
    nom: string;
    outil: string;
    disponible: boolean;
    version: string | null;
    executable: string | null;
    erreur: string | null;
  };
  fournisseurs: string[];
  executeurs: Record<string, string | null>;
  reglages: ReglagesServeur;
  usages: Record<string, { libelle: string; description: string }>;
  modeles: { id: string; libelle: string; [cle: string]: unknown }[];
  /** Efforts de Claude ('' : celui par défaut). */
  efforts: string[];
  quota: QuotaIa | null;
  extensions: string[];
}

/** Utilisation de l'abonnement Claude (événement « quota » de Claude Code), et sa date. */
interface QuotaIa {
  date?: number;
  unifiedWindows?: {
    five_hour?: { utilization: number; resetsAt?: number };
    seven_day?: { utilization: number; resetsAt?: number };
  };
  [cle: string]: unknown;
}

/** Réglages du serveur (_outils/quiz/reglages.json). */
interface ReglagesServeur {
  port: number;
  fournisseur: string;
  ordre: string[];
  claude: { executable: string };
  codex: { executable: string; modele: string };
  gemini: { executable: string; modele: string };
  usages: Record<string, { modele: string; effort: string }>;
}

/** Résultat d'une exécution de code (/api/executer). */
interface ResultatExecution {
  erreur?: string;
  compilation?: string;
  avertissements?: string;
  resultats?: ResultatSql[];
  executions?: ExecutionProgramme[];
  duree?: number;
}
interface ResultatSql {
  colonnes?: string[];
  lignes?: (string | null)[][];
  total?: number;
  message?: string;
  erreur?: string;
}
interface ExecutionProgramme {
  sortie: string;
  erreur: string;
  code: number | null;
  duree: number;
}

/** Infos d'un assistant IA. */
interface InfosAssistant {
  fournisseur: string;
  nom: string;
  outil: string;
}

/** Flux d'événements d'un appel à l'IA. */
interface FluxIa<R = unknown> {
  promesse: Promise<R>;
  annuler(): void;
}

/** Données d'un événement du flux (session, debut, texte, outil, bascule, quota, fin, erreur). */
interface DonneesFlux {
  session?: string | null;
  modele?: string | null;
  texte?: string;
  nom?: string;
  detail?: string;
  de?: string;
  vers?: string;
  raison?: string;
  info?: unknown;
  message?: string;
  fournisseur?: string | null;
  duree?: number;
  bascules?: { de: string; raison: string }[];
  [cle: string]: unknown;
}

/** QuizApp.connexion (connexion.js). */
interface ConnexionQuiz {
  /** Page servie par le serveur local, API joignable. */
  enLigne: boolean;
  etat: EtatServeur | null;
  /** Page ouverte depuis le disque, mais serveur lancé. */
  serveurDetecte: boolean;
  port: number;
  ASSISTANTS: string[];
  surChangement(f: (c: ConnexionQuiz) => void): void;
  cheminRelatif(): string;
  page(): string;
  urlServeur(chemin?: string | null): string;
  json<R = Record<string, unknown>>(
    methode: string,
    route: string,
    corps?: unknown,
    options?: { keepalive?: boolean },
  ): Promise<R>;
  flux(route: string, corps: unknown, surEvenement: (type: string, donnees: DonneesFlux) => void): FluxIa<DonneesFlux>;
  executer(demande: unknown): Promise<ResultatExecution>;
  tentatives(): Promise<ResumeTentative[]>;
  lireTentative(fichier: string): Promise<Tentative>;
  sauverTentative(t: Tentative, keepalive?: boolean): Promise<string>;
  supprimerTentative(id: string): Promise<unknown>;
  catalogue(): Promise<CatalogueQuiz>;
  reglages(): Promise<ReglagesServeur>;
  modifierReglages(r: unknown): Promise<ReglagesServeur>;
  tester(usage: string): Promise<{ ok: boolean; texte: string; modele: string | null; duree: number }>;
  corriger(question: unknown, reponse: unknown): Promise<CorrectionIa>;
  generer(options: unknown, page?: string): Promise<TacheGeneration>;
  tache(id: string): Promise<TacheGeneration>;
  annulerTache(id: string): Promise<TacheGeneration>;
  claudeDisponible(): boolean;
  infosAssistant(f: string): InfosAssistant;
  assistant(): InfosAssistant;
  choisirAssistant(f: string): Promise<EtatServeur>;
  executable(langage: string): boolean;
  rafraichir(forcer?: boolean): Promise<EtatServeur>;
  initialiser(): Promise<EtatServeur | null>;
}

/** Génération d'un quiz en arrière-plan (serveur : lib/taches.js). */
interface TacheGeneration {
  id: string;
  page: string;
  etat: string;
  debut: number;
  fin: number | null;
  journal: { t: number; type: string; texte: string }[];
  fichier: string | null;
  erreur: string | null;
  session: string;
  quota: unknown;
  fournisseur: string | null;
  modele: string | null;
}

/** Tentatives d'un quiz du catalogue (profil actif). */
interface BilanTentatives {
  nombre: number;
  meilleur: number | null;
  dernier: { id: string; date: string; pourcent: number | null; fichier?: string } | null;
  en_cours: {
    id: string;
    fichier?: string;
    position: number | null;
    nb: number;
    repondues: number;
    maj?: string;
  } | null;
}

/** Quiz d'une matière du catalogue. */
interface QuizCatalogue {
  id: string;
  titre: string;
  page: string;
  nb: number;
  types: string[];
  tentatives: BilanTentatives;
}

/** TD interactif d'une matière (extension de l'atelier) et avancement du travail. */
interface TravailCatalogue {
  titre: string;
  page: string;
  ateliers: number;
  commences: number;
  corriges: number;
  maj?: string | null;
  [cle: string]: unknown;
}

/** Matière du catalogue : cours, quiz et TD. */
interface MatiereCatalogue {
  chemin: string;
  id: string | null;
  niveau: string;
  nom: string;
  teinte: string;
  accueil: string | null;
  travail: string | null;
  cours: { titre: string; page: string }[];
  quiz: QuizCatalogue[];
  travaux?: TravailCatalogue[];
}

/** Réponse de /api/catalogue. */
interface CatalogueQuiz {
  matieres: MatiereCatalogue[];
  taches: TacheGeneration[];
}

/** QuizApp.archives (archives.js). */
interface ArchivesQuiz {
  sauver(obtenir: () => Tentative, options?: { immediat?: boolean; keepalive?: boolean }): Promise<string | null>;
  vider(keepalive?: boolean): Promise<string | null>;
  lister(idQuiz: string): Promise<ResumeTentative[]>;
  lire(idQuiz: string, resume: ResumeTentative): Promise<Tentative | null>;
  enCours(idQuiz: string): Promise<Tentative | null>;
  abandonner(t: Tentative): Promise<unknown>;
  telecharger(t: Tentative): void;
  surEtat(f: (etat: string, detail?: string) => void): void;
  oublier(): void;
}

/** Titre, matière et niveau du quiz, lus dans la page. */
interface MetaQuiz {
  titre: string;
  niveau: string;
  matiere: string;
}

/** Objet Quiz (moteur.js, complété par ecran-accueil.js, ecran-question.js, ecran-resultats.js). */
interface Quiz {
  racine: HTMLElement;
  d: DonneesQuiz;
  parId: Record<string, Question>;
  meta: MetaQuiz;
  zone: HTMLElement;
  reglages: ReglagesSession;
  session: SessionQuiz | null;
  sessionLibre?: { conversations: Record<string, ConversationIa> };
  chronoDebut: number | null;
  ecran?: string | null;
  widget?: Widget | null;
  minuteur?: ReturnType<typeof setInterval>;

  /* moteur.js */
  themes(): Record<string, number>;
  typesPresents(): Record<string, number>;
  dureeEstimee(n?: number): number;
  nouvelleSession(questions: Question[], mode: string): SessionQuiz;
  questions(): Question[];
  repondue(id: string): boolean;
  accumuler(): void;
  dureeTotale(): number;
  conversation(cle: string): ConversationIa;
  noter(q: Question, v: unknown): Promise<Notation>;
  score(): ScoreQuiz;
  enonceComplet(q: Question): string | undefined;
  detailQuestion(q: Question): DetailQuestion;
  tentative(): Tentative;
  sauver(immediat?: boolean): Promise<string | null>;
  etatSauvegarde(etat: string, detail?: string | null): void;
  contexteQuestion(id: string): ContexteQuestion;
  contexteGeneral(): ContexteIa;
  resumeTentative(): string;
  ouvrirClaudeGeneral(options?: { cle?: string; titre?: string; accueil?: string; suggestions?: SuggestionIa[] }): void;
  vider(): void;
  remonter(): void;
  erreur(message: string): void;

  /* ecran-accueil.js */
  /** Tentative archivée relue (résultats sans reprise). */
  revue?: boolean;
  tentatives?: ResumeTentative[];
  resumeEnCours?: ResumeTentative | null;
  accueil(): void;
  chargerHistorique(reprise: HTMLElement, hist: HTMLElement): void;
  courbe(liste: ResumeTentative[]): HTMLElement;
  afficherReprise(zone: HTMLElement, t: ResumeTentative): void;
  commencer(questions: Question[]): void;
  reprendre(resume: ResumeTentative): void;
  revoirTentative(resume: ResumeTentative): void;
  suivreAncre(): void;
  dialogueGeneration(): void;

  /* ecran-question.js : zones de la question affichée */
  zoneRep: HTMLElement;
  zoneIndices: HTMLElement;
  outils: HTMLElement;
  retour: HTMLElement;
  actions: HTMLElement;
  aide: HTMLElement;
  navigation?: HTMLElement;
  afficherQuestion(i: number): void;
  questionCourante(): Question;
  surChangement(): void;
  allerA(k: number): void;
  navigateur(qs: Question[], i: number): HTMLElement;
  /** a-faire, repondue, juste, partielle, fausse ou a-evaluer. */
  etatQuestion(id: string): string;
  majNavigateur(): void;
  majOutils(): void;
  suggestionsQuestion(id: string): SuggestionIa[];
  ouvrirClaude(id: string, silencieux?: boolean): void;
  boutonsQuestion(): void;
  enregistrer(): void;
  quitter(): void;
  confirmerFin(): void;
  valider(passer: boolean): void;
  montrerCorrection(apresValidation?: boolean): void;
  /** Réponse modèle et auto-évaluation (questions ouvertes, code non exécuté, atelier). */
  blocModele(q: Question & Partial<QuestionOuverte>, surNote: (note: number) => void): HTMLElement;
  blocCorrection(c: CorrectionIa): HTMLElement;
  remplirRetour(): void;
  boutonsSuite(): void;
  clavier(e: KeyboardEvent): void;

  /* ecran-resultats.js */
  cadreBilan: HTMLElement;
  cadreEvaluation: HTMLElement;
  terminer(): void;
  afficherResultats(): void;
  relancer(questions: Question[]): void;
  rendreBilan(): void;
  majBilan(): void;
  rendreEvaluation(): void;
  texteTentative(): string;
  demanderEvaluation(): void;
  questionBilan(): void;
  itemRevue(q: Question, i: number): HTMLElement;
}

/** Proposition de message toute prête, sous le fil de la conversation. */
interface SuggestionIa {
  libelle: string;
  message: string;
  remplir?: boolean;
}

interface ConstructeurQuiz {
  new (racine: HTMLElement, donnees: DonneesQuiz): Quiz;
  prototype: Quiz;
}

/** Options de l'éditeur de code. */
interface OptionsEditeur {
  langage?: string;
  /** Nom d'une langue highlight.js enregistrée ailleurs (syntaxes de l'atelier). */
  hljs?: string;
  libelle?: string;
  valeur?: string;
  lignes?: number;
  surExecuter?: () => void;
  lectureSeule?: boolean;
}

/** Éditeur de code (code.js). */
interface EditeurCode {
  boite: HTMLDivElement;
  valeur(): string;
  definir(v: string): void;
  focus(): void;
  desactiver(oui?: boolean): void;
  saisie: HTMLTextAreaElement;
}

/** QuizApp.code (code.js). */
interface CodeQuiz {
  editeur(parent: HTMLElement, options?: OptionsEditeur): EditeurCode;
  afficherResultat(zone: HTMLElement, langage: string, r: ResultatExecution): void;
  rapport(r: RapportCorrection | null | undefined): HTMLDivElement;
  activerExtraits(zone: HTMLElement): void;
  tableSql(r: ResultatSql, titre?: string | null): HTMLDivElement;
  NOMS: Record<string, string>;
}

/** Bouton du pied d'une boîte de dialogue, ou espace qui pousse les suivants à droite. */
type ActionDialogue =
  | { espace: true }
  | { espace?: undefined; libelle: string; classe?: string; icone?: string; action(fermer: () => void): void };

/** Options de dialogues.ouvrir(). */
interface OptionsDialogue {
  titre: string;
  contenu?: Node;
  classe?: string;
  actions?: ActionDialogue[];
  surFermeture?: () => void;
}

/** Boîte de dialogue ouverte. */
interface Dialogue {
  dialogue: HTMLDialogElement;
  corps: HTMLDivElement;
  fermer(): void;
  /** Remplace les boutons du pied. */
  actions(liste?: ActionDialogue[]): void;
}

/** Réponse proposée par dialogues.confirmer(). */
interface ChoixConfirmation<V> {
  libelle: string;
  classe?: string;
  valeur: V;
}

/** QuizApp.dialogues (dialogues.js). */
interface DialoguesQuiz {
  ouvrir(o: OptionsDialogue): Dialogue;
  confirmer<V>(titre: string, texte: string, choix: ChoixConfirmation<V>[]): Promise<V | null>;
  serveur(): void;
  reglages(): void;
  menuIa(ancre: HTMLElement): void;
  configurerIa(f: string): void;
  generer(o: { donnees?: DonneesQuiz; derniere?: unknown; page?: string }): void;
  suivre(id: string): Dialogue;
  tacheEnCours(): Promise<TacheGeneration | null>;
}

/** Textes de l'interface, par langue. */
type TextesQuiz = Record<string, Record<string, string>>;

/** window.QuizApp. */
interface QuizApp {
  version: string;
  /** …/_outils/quiz/assets/ */
  base: string;
  /** Racine des données (…/ula/). */
  racine: string;
  /** Résolue quand le serveur local est détecté et la barre complétée. */
  pret: Promise<unknown>;
  _pret(valeur?: unknown): void;

  /* textes.js */
  TEXTES: TextesQuiz;
  t(cle: string, vars?: Record<string, unknown>): string;
  tn(cle: string, n: number, vars?: Record<string, unknown>): string;
  libelleType(type: string): string;
  langue(): string;
  locale(): string;

  outils: OutilsQuiz;
  markdown(source: unknown): string;
  connexion: ConnexionQuiz;

  /* types.js */
  types: TypesQuestions;
  resumeTexte(q: Question, v: unknown, etat: EtatQuestion | undefined): string | null;
  LETTRES: string;

  code: CodeQuiz;
  /** Rapports de correction propres à un autre outil (l'atelier), par type. */
  rapports?: Record<string, (r: RapportCorrection) => HTMLElement>;
  archives: ArchivesQuiz;
  claude: ClaudeQuiz;
  /** Noms des types en français, dans l'ordre des cases (dialogues.js). */
  LIBELLES_TYPES: Record<string, string>;
  dialogues: DialoguesQuiz;
  Quiz: ConstructeurQuiz;
  /** Données du quiz affiché. */
  donnees?: DonneesQuiz;
  /** Quiz affiché (demarrage.js). */
  quiz?: Quiz;

  /* portail.js */
  Portail: ConstructeurPortail;
  portail?: Portail;
}

/** Portail du serveur local (portail.js). */
interface Portail {
  racine: HTMLElement;
  zone: HTMLElement;
  libeller(): void;
  afficher(): void;
  rendre(cat: CatalogueQuiz): void;
}
interface ConstructeurPortail {
  new (racine: HTMLElement): Portail;
  prototype: Portail;
}

/** window.Atelier (_outils/atelier/assets/atelier.js), vu du quiz. */
interface AtelierPourQuiz {
  /** Résolue quand l'atelier est chargé. */
  charge: Promise<unknown>;
  /** Ajoute le type de question « atelier » au quiz. */
  brancherQuiz?(A: QuizApp): void;
}

/** Charte des cours (_outils/charte/assets/cours.js). */
interface Charte {
  preparerCode(zone: HTMLElement): void;
  preparerTableaux(zone: HTMLElement): void;
  preparerLiens(zone: HTMLElement): void;
  rendreMaths(zone: HTMLElement): void;
  [cle: string]: unknown;
}

/** highlight.js, chargé par la charte. */
interface Hljs {
  getLanguage(nom: string): unknown;
  registerLanguage(nom: string, grammaire: (hljs: Hljs) => object): void;
  QUOTE_STRING_MODE: object;
  highlight(code: string, options: { language: string; ignoreIllegals?: boolean }): { value: string };
}

interface Window {
  QuizApp: QuizApp;
  hljs?: Hljs;
  Charte?: Charte;
  /** Langue de l'application (cours.js). */
  ulaLangueCourante?: () => string;
  Atelier?: AtelierPourQuiz;
}
