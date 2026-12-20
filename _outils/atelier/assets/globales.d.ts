// Globales des ateliers (_outils/atelier/assets/) : atelier.js crée window.Atelier, puis chaque
// module de js/ y range ce qu'il offre (noyau, syntaxe, éditeurs, vues, espace…). Les modules de
// la logique (noyau, syntaxe, editeurs/) se chargent aussi dans Node (outils/charger.js), où
// window ne contient que { Atelier }. Les types de l'outil de quiz (window.QuizApp,
// AtelierPourQuiz) viennent de _outils/quiz/assets/globales.d.ts, inclus par tsconfig.json.

/* Messages, écarts, résultats ------------------------------------------------ */

/** Erreur de lecture de la vue texte : numéro de ligne (à partir de 1) et message. */
interface ErreurLecture {
  ligne: number;
  message: string;
}

type NiveauControle = 'erreur' | 'attention' | 'info';

/** Message d'un contrôle (Vérifier) ; cible : élément visé sur le dessin. */
interface MessageControle {
  niveau: NiveauControle;
  message: string;
  cible?: string;
}

type NatureEcart = 'manque' | 'exces' | 'different';

/** Écart avec la solution (Comparer) ; cible : élément visé sur le dessin. */
interface Ecart {
  nature: NatureEcart;
  message: string;
  cible?: string;
}

/** Résultat d'une comparaison avec la solution. */
interface Comparaison {
  score: number;
  ecarts: Ecart[];
  resume: string;
  /** Langage reconnu par un automate, résultat d'une requête… selon l'éditeur. */
  [cle: string]: unknown;
}

/** Résultat d'un calcul F1 entre deux ensembles de faits. */
interface ResultatF1 {
  score: number;
  communs: string[];
  manquants: string[];
  exces: string[];
}

/** Multiplicité lue : max vaut Infinity pour « * ». */
interface Multiplicite {
  min: number;
  max: number;
}

/** Une ligne utile d'un texte (Atelier.syntaxe.lignes). */
interface LigneTexte {
  num: number;
  indent: number;
  texte: string;
}

/** Tests d'un exercice (champ « tests » d'un atelier), selon l'éditeur. */
type TestsAtelier = unknown;

/** Options d'un atelier (champ « options »), propres à chaque éditeur. */
type OptionsAtelier = Record<string, unknown>;

/* Contrat des éditeurs (logique, sans DOM) ----------------------------------- */

/** Ce que tout éditeur offre (voir editeurs/texte.js). M : modèle ; O : options. */
interface Editeur<M = unknown, O = OptionsAtelier> {
  nom: string;
  readonly libelle: string;
  description: string;
  /** { nom: description } des options reconnues (vérifiées par outils/verifier.js). */
  options?: Record<string, string>;
  /** Aide de la syntaxe texte (HTML). */
  readonly aide: string;
  /** Pas de vue dessin. */
  sansDessin?: boolean;
  /** Évaluation par le serveur (SQL exécuté, code testé). */
  asynchrone?: boolean;
  vide(options?: O): M;
  lire(texte: string, options?: O): { modele: M; erreurs: ErreurLecture[] };
  ecrire(modele: M, options?: O): string;
  /** Garde ce que le texte ne décrit pas (positions…). */
  fusionner?(nouveau: M, ancien: M | null | undefined): M;
  controler(modele: M, options?: O, tests?: TestsAtelier): MessageControle[];
  comparer(modele: M, solution: M, options?: O): Comparaison | null;
  /** Noms des éléments que l'on peut viser (remarques de Claude). */
  cibles?(modele: M): string[];
  estVide(modele: M): boolean;
}

/** État enregistrable du travail d'un atelier (fichier td_results/). */
interface EtatTravail {
  editeur: string;
  modele: unknown;
  texte: string | null;
  resume: string;
  maj: string;
  papier?: { source: string; date: string };
  /* Propres à l'espace de travail (espace.js, claude.js). */
  annotations?: Annotation[];
  reponse?: string;
  correction?: CorrectionAtelier | null;
  solutionVue?: boolean;
  conversation?: ConversationIa;
  [cle: string]: unknown;
}

/** Champ « papier » d'un atelier : texte, lignes, ou objet décrit. */
type TravailPapierSource =
  string | string[] | { texte?: string | string[]; source?: string; date?: string; note?: string };

/* Noyau et syntaxe ----------------------------------------------------------- */

interface NoyauAtelier {
  sansAccents(t: unknown): string;
  cle(nom: unknown): string;
  memeCible(a: string | null | undefined, x: string | null | undefined): boolean;
  lignesDe(v: unknown): string;
  copie<T>(o: T): T;
  echapper(t: unknown): string;
  distance(a: string | number | null | undefined, b: string | number | null | undefined): number;
  voisins(a: unknown, b: unknown): boolean;
  multiplicite(texte: unknown): Multiplicite | null;
  multNormale(texte: unknown): string;
  message(niveau: NiveauControle, texte: string, cible?: string | null): MessageControle;
  ecart(nature: NatureEcart, texte: string, cible?: string | null): Ecart;
  f1(faitsEtudiant: Iterable<string>, faitsSolution: Iterable<string>, poids?: Record<string, number>): ResultatF1;
  apparier<T, U>(
    listeA: T[],
    listeB: U[],
    nom: (x: T | U) => string,
    similarite?: (a: T, b: U) => number,
  ): { paires: [T, U][]; seulsA: T[]; seulsB: U[] };
  pluriel(n: number, mot: string, motPluriel?: string): string;
  travailPapier(
    ed: Editeur,
    papier: TravailPapierSource,
    options?: OptionsAtelier,
  ): { etat: EtatTravail; erreurs: ErreurLecture[]; note: string };
  el<K extends keyof HTMLElementTagNameMap>(
    balise: K,
    classe?: string | null,
    texte?: unknown,
  ): HTMLElementTagNameMap[K];
  el(balise: string, classe?: string | null, texte?: unknown): HTMLElement;
  svg<K extends keyof SVGElementTagNameMap>(
    balise: K,
    attributs?: Record<string, unknown> | null,
    parent?: Element | null,
  ): SVGElementTagNameMap[K];
  svg(balise: string, attributs?: Record<string, unknown> | null, parent?: Element | null): SVGElement;
  texteSvg(
    parent: Element | null,
    x: number,
    y: number,
    contenu: unknown,
    classe?: string | null,
    ancre?: string | null,
  ): SVGTextElement;
  bouton(
    texte: unknown,
    classe?: string | null,
    action?: ((e: MouseEvent) => void) | null,
    titre?: string | null,
  ): HTMLButtonElement;
  cadreLisible(rendu: HTMLElement | SVGElement, classe?: string | null): HTMLDivElement;
  largeurTexte(texte: unknown, police: string): number;
  police(variable: string, taille: number, graisse?: number): string;
  emetteur<T extends object>(objet: T): T & Emetteur;
}

/** Petit émetteur d'événements (Atelier.noyau.emetteur). */
interface Emetteur {
  /** T : type des données de l'événement (non vérifié). */
  sur<T = unknown>(nom: string, f: (donnees: T) => void): this;
  emettre(nom: string, donnees?: unknown): void;
}

interface SyntaxeAtelier {
  lignes(texte: unknown): LigneTexte[];
  decouper(texte: string, separateur: string): string[];
  indexHors(texte: string, caractere: string): number;
  equilibre(texte: string): boolean;
  sansGuillemets(t: string | null | undefined): string;
  nomValide(t: string): boolean;
  erreur(num: number, texte: string): ErreurLecture;
  sansCommentaire(ligne: string): string;
}

/* window.Atelier -------------------------------------------------------------- */

/** Les éditeurs connus (editeurs/*.js), et tout autre éditeur ajouté. */
interface EditeursAtelier {
  [nom: string]: Editeur | undefined;
  texte: Editeur<ModeleTexte>;
  code: EditeurCodeAtelier;
  sql: EditeurSql;
  table: EditeurTable;
  relationnel: EditeurRelationnel;
  processus: EditeurProcessus;
  sequence: EditeurSequence;
  chronogramme: EditeurChronogramme;
  cas: Editeur<ModeleCas, Record<string, never>>;
  graphe: EditeurGraphe;
  classes: EditeurClasses;
}

/** Les vues des éditeurs (vues/*.js), et toute autre vue ajoutée. */
interface VuesAtelier {
  [nom: string]: Vue<unknown, OptionsAtelier> | undefined;
  texte: Vue<ModeleTexte, OptionsTexte>;
  code: Vue<ModeleCode, OptionsCode>;
  sql: Vue<ModeleCode, OptionsSql>;
  table: Vue<ModeleTable, OptionsTable>;
  relationnel: Vue<ModeleRelationnel, OptionsRelationnel>;
  processus: Vue<ModeleProcessus, OptionsProcessus>;
  sequence: Vue<ModeleSequence, OptionsAtelier>;
  chronogramme: Vue<ModeleChronogramme, OptionsChronogramme>;
  cas: Vue<ModeleCas, OptionsAtelier>;
  graphe: Vue<ModeleGraphe, OptionsGraphe>;
  classes: Vue<ModeleClasses, OptionsClasses>;
}

interface Atelier extends AtelierPourQuiz {
  version: string;
  /** …/_outils/atelier/assets/ */
  base?: string;
  /** …/ (racine du site) */
  racine?: string;
  editeurs: EditeursAtelier;
  vues: VuesAtelier;
  /** Résout Atelier.charge (atelier.js). */
  _charge?: (valeur?: unknown) => void;

  /* noyau.js */
  langue(): 'fr' | 'en';
  tr<T = string>(fr: T, en: T): T;
  nomIa(): string;
  noyau: NoyauAtelier;

  /* syntaxe.js */
  syntaxe: SyntaxeAtelier;

  /* historique.js, disposition.js, canevas.js, formulaire.js */
  Historique: ConstructeurHistorique;
  disposition: DispositionAtelier;
  geometrie: GeometrieAtelier;
  Canevas: ConstructeurCanevas;
  formulaire: FormulaireAtelier;

  /* sauvegarde.js */
  Sauvegarde: ConstructeurSauvegarde;

  /* espace.js, claude.js, quiz.js, demarrage.js */
  Espace: ConstructeurEspace;
  claudeAtelier: ClaudeAtelier;
  brancherQuiz(Q: QuizApp): void;
  /** Espaces de la page (demarrage.js). */
  espaces: Espace[];
}

/* Éditeurs : modèles et options ------------------------------------------------ */

/** editeurs/texte.js : réponse rédigée. */
interface ModeleTexte {
  texte: string;
}
/** Options de la vue « texte ». */
interface OptionsTexte {
  lignes?: number;
  placeholder?: string;
}

/** editeurs/code.js : programme écrit librement. */
interface ModeleCode {
  code: string;
}
interface OptionsCode {
  /** ruby (défaut), c, c-posix, python, javascript, java, sql, bash */
  langage?: string;
  lignes?: number;
  entree?: string;
}
interface EditeurCodeAtelier extends Editeur<ModeleCode, OptionsCode> {
  /** Nom affiché de chaque langage. */
  LANGAGES: Record<string, string>;
  /** Blocs Ruby ouverts et « end » d'un code. */
  blocsRuby(code: string): { ouverts: number; fermes: number };
}

/** editeurs/sql.js : SQL exécuté par le serveur local (modèle : ModeleCode). */
interface TestSql {
  nom?: string;
  requete: string;
  doit?: 'reussir' | 'echouer';
  /** Même résultat qu'avec le script de la solution. */
  resultat?: boolean;
}
interface OptionsSql {
  jeu?: string;
  mode?: 'requete' | 'script';
  ordre?: boolean;
  colonnes?: boolean;
  lignes?: number;
  tests?: TestSql[];
}
/** Demande d'exécution envoyée au serveur local (/api/executer). */
interface DemandeExecution {
  langage: string;
  jeu: string;
  requetes: string[];
}
/** Réponse du serveur à une demande d'exécution. */
interface ReponseExecution {
  erreur?: string;
  resultats?: ResultatSql[];
}
/** Détail d'un test d'un script SQL. */
interface DetailTestSql {
  nom: string;
  requete: string;
  ok: boolean;
  message: string;
}
/** Résultat d'une évaluation par le serveur ; score null : rien à comparer. */
interface ResultatEvaluation {
  score: number | null;
  ecarts: Ecart[];
  resume: string;
  details?: DetailTestSql[];
  obtenu?: ResultatSql;
  attendu?: ResultatSql;
}
/** Évaluation préparée : demandes à exécuter, puis lecture des réponses. */
interface EvaluationAtelier {
  demandes: DemandeExecution[];
  interpreter(reponses: ReponseExecution[]): ResultatEvaluation;
}
interface EditeurSql extends Editeur<ModeleCode, OptionsSql> {
  evaluation(
    modele: ModeleCode | null | undefined,
    solution: ModeleCode | null | undefined,
    options?: OptionsSql,
    jeu?: string,
  ): EvaluationAtelier;
  comparerResultats(
    obtenu: ResultatSql | null | undefined,
    attendu: ResultatSql | null | undefined,
    options?: OptionsSql,
  ): { ok: boolean; message: string };
}

/** editeurs/table.js : grille de valeurs ; la première ligne donne les en-têtes. */
interface ModeleTable {
  colonnes: string[];
  lignes: string[][];
}
type TypeColonne = 'entier' | 'nombre' | 'date' | 'booleen';
interface OptionsTable {
  verrou?: 'entetes' | 'depart' | 'aucun';
  lignes?: boolean;
  colonnes?: boolean;
  ordre?: boolean;
  casse?: boolean;
  accents?: boolean;
  tolerance?: number;
  cles?: string[];
  types?: Record<string, TypeColonne>;
  mono?: boolean;
  complet?: boolean;
}
interface EditeurTable extends Editeur<ModeleTable, OptionsTable> {
  /** Deux cases ont-elles la même valeur (nombres, casse, accents selon les options) ? */
  egales(a: unknown, b: unknown, options: OptionsTable): boolean;
}

/** editeurs/relationnel.js : modèle relationnel. */
interface ReferenceRelationnelle {
  table: string;
  colonne: string | null;
}
interface AttributRelationnel {
  nom: string;
  /** Fait partie de la clé primaire (souligné). */
  cle: boolean;
  /** Clé étrangère (#). */
  etrangere: boolean;
  /** Référence écrite entre parenthèses. */
  ref: ReferenceRelationnelle | null;
  type: string | null;
}
interface Relation {
  nom: string;
  attributs: AttributRelationnel[];
  /** Ligne de la vue texte. */
  ligne?: number;
}
interface ModeleRelationnel {
  relations: Relation[];
}
interface OptionsRelationnel {
  /** false : ne pas signaler une clé étrangère vers une relation définie plus bas. */
  ordre?: boolean;
}
type StatutCleEtrangere =
  'ok' | 'table-inconnue' | 'colonne-inconnue' | 'colonne-ambigue' | 'introuvable' | 'ambigue' | 'pas-cle';
/** Relation et colonne visées par une clé étrangère. */
interface ResolutionCle {
  cible: Relation | null;
  colonne: AttributRelationnel | null | undefined;
  statut: StatutCleEtrangere;
  candidats?: Relation[];
}
interface EditeurRelationnel extends Editeur<ModeleRelationnel, OptionsRelationnel> {
  resoudre(m: ModeleRelationnel, rel: Relation, att: AttributRelationnel): ResolutionCle | null;
}

/** editeurs/processus.js : arbre de processus (ou organigramme). */
interface NoeudProcessus {
  id: string;
  nom: string;
  etiquette: string;
  /** id du père, null pour une racine. */
  parent: string | null;
}
interface ModeleProcessus {
  noeuds: NoeudProcessus[];
  organigramme: boolean;
}
interface OptionsProcessus {
  etiquettes?: boolean;
  ordre?: boolean;
  organigramme?: boolean;
}
interface EditeurProcessus extends Editeur<ModeleProcessus, OptionsProcessus> {
  enfants(m: ModeleProcessus, id: string | null | undefined): NoeudProcessus[];
  racines(m: ModeleProcessus): NoeudProcessus[];
}

/** editeurs/sequence.js : diagramme de séquence UML. */
interface ParticipantSequence {
  nom: string;
  genre: 'acteur' | 'objet';
  classe: string;
}
interface MessageSequence {
  type: 'message';
  de: string;
  vers: string;
  genre: 'synchrone' | 'asynchrone' | 'retour';
  texte: string;
  ligne?: number;
}
interface SectionFragment {
  garde: string;
  elements: ElementSequence[];
}
interface FragmentSequence {
  type: 'fragment';
  genre: 'alt' | 'boucle' | 'opt' | 'par';
  sections: SectionFragment[];
  ligne?: number;
}
type ElementSequence = MessageSequence | FragmentSequence;
interface ModeleSequence {
  participants: ParticipantSequence[];
  elements: ElementSequence[];
}
interface EditeurSequence extends Editeur<ModeleSequence, Record<string, never>> {
  /** Liste à plat des messages, dans l'ordre (fragments compris). */
  messages(m: ModeleSequence): MessageSequence[];
}

/** editeurs/chronogramme.js : une ligne par processus, une case par unité de temps. */
interface EtatChronogramme {
  /** Une lettre. */
  code: string;
  libelle: string;
}
interface LigneChronogramme {
  nom: string;
  /** Code de l'état de chaque case, null : rien. */
  cases: (string | null)[];
}
interface ModeleChronogramme {
  debut: number;
  fin: number;
  /** Durée d'une case (absente des modèles enregistrés avant son arrivée : 1). */
  pas: number;
  etats: EtatChronogramme[];
  lignes: LigneChronogramme[];
}
interface SegmentChronogramme {
  code: string;
  debut: number;
  fin: number;
}
interface OptionsChronogramme {
  debut?: number;
  fin?: number;
  pas?: number;
  etats?: EtatChronogramme[];
  processeurs?: number;
  actif?: string;
  durees?: Record<string, number>;
  niveaux?: Record<string, number>;
  repos?: number | false;
  marques?: Record<string, string>;
  graduations?: string | string[];
}
interface EditeurChronogramme extends Editeur<ModeleChronogramme, OptionsChronogramme> {
  /** États par défaut : x Exécution, p Prêt, b Bloqué. */
  ETATS: EtatChronogramme[];
  segments(ligne: LigneChronogramme, debut: number, pas?: number): SegmentChronogramme[];
  pasDe(m: ModeleChronogramme | null | undefined): number;
  /** Niveau d'une case (entre -1 et 1) ; null : rien à tracer. */
  niveauDe(options: OptionsChronogramme | null | undefined, code: string | null | undefined): number | null;
  graduationsDe(options: OptionsChronogramme | null | undefined, n: number): string[] | null;
}

/** editeurs/cas.js : diagramme de cas d'utilisation UML. */
interface ElementCas {
  nom: string;
  /** Position sur le dessin (gardée par fusionner). */
  x?: number;
  y?: number;
}
interface ActeurCas extends ElementCas {
  genre: 'humain' | 'systeme';
}
type TypeLienCas = 'association' | 'generalisation' | 'include' | 'extend';
interface LienCas {
  type: TypeLienCas;
  a: string;
  b: string;
  etiquette: string;
}
interface ModeleCas {
  systeme: string;
  acteurs: ActeurCas[];
  cas: ElementCas[];
  liens: LienCas[];
}

/** editeurs/graphe.js : graphes, automates et PERT potentiel-étapes. */
interface NoeudGraphe {
  nom: string;
  initial: boolean;
  final: boolean;
  /** PERT : dates au plus tôt et au plus tard de l'étape (texte, vide si inconnue). */
  tot?: string;
  tard?: string;
  /** Position sur le dessin (gardée par fusionner). */
  x?: number;
  y?: number;
}
interface ArcGraphe {
  a: string;
  b: string;
  etiquette: string;
}
interface ModeleGraphe {
  oriente: boolean;
  automate: boolean;
  pert: boolean;
  noeuds: NoeudGraphe[];
  arcs: ArcGraphe[];
}
interface OptionsGraphe {
  oriente?: boolean;
  automate?: boolean;
  deterministe?: boolean;
  complet?: boolean;
  afn?: boolean;
  pondere?: boolean;
  alphabet?: string[];
  pert?: boolean;
}
/** Tests d'un automate : mots acceptés et rejetés. */
interface TestsGraphe {
  acceptes?: string[];
  rejetes?: string[];
}
/** Tâche lue sur un arc PERT ; null : ni tâche ni fictive. */
type TachePert =
  { fictive: true; duree: number; nom?: undefined } | { nom: string; duree: number; fictive?: undefined };
/** Tâche réelle d'un PERT (editeurs/graphe.js, tachesPert). */
interface TacheReellePert {
  nom: string;
  duree: number;
  arc: string;
  /** Tâches qui la précèdent (à travers les fictives). */
  avant: string[];
  debut: number | null;
  fin: number | null;
}
interface EditeurGraphe extends Editeur<ModeleGraphe, OptionsGraphe> {
  controler(modele: ModeleGraphe | null | undefined, options?: OptionsGraphe, tests?: TestsGraphe): MessageControle[];
  accepte(m: ModeleGraphe, mot: string, alpha?: string[]): boolean;
  alphabet(m: ModeleGraphe, options?: OptionsGraphe): string[];
  /** Plus court mot sur lequel deux automates diffèrent, ou null (langages égaux). */
  motDistinctif(
    m1: ModeleGraphe,
    m2: ModeleGraphe,
    alpha: string[],
    limite?: number,
  ): { mot: string[]; accepte1: boolean } | null;
  symboles(etiquette: string | null | undefined): string[];
  tachePert(etiquette: string | null | undefined): TachePert | null;
}

/** editeurs/classes.js : diagramme de classes (ou d'objets) UML. */
interface AttributClasse {
  /** Visibilité : + - # ~ ou vide. */
  vis: string;
  nom: string;
  type: string;
  mult: string;
  /** Valeur par défaut (valeur d'un objet). */
  defaut: string;
  contraintes: string[];
}
interface MethodeClasse {
  vis: string;
  nom: string;
  params: string;
  type: string;
  contraintes: string[];
}
type GenreClasse = 'classe' | 'abstraite' | 'interface' | 'enumeration' | 'objet';
interface ClasseUml {
  nom: string;
  genre: GenreClasse;
  stereotype: string;
  /** Classe d'un objet. */
  type?: string;
  attributs: AttributClasse[];
  methodes: MethodeClasse[];
  ligne?: number;
  /** Position sur le dessin (gardée par fusionner). */
  x?: number;
  y?: number;
}
type GenreLienClasses = 'association' | 'composition' | 'agregation' | 'heritage' | 'realisation' | 'dependance';
interface LienClasses {
  a: string;
  b: string;
  genre: GenreLienClasses;
  /** Multiplicités et rôles des extrémités a et b. */
  ma: string;
  ra: string;
  mb: string;
  rb: string;
  nom: string;
  /** Sens de lecture du nom : '>', '<' ou vide. */
  sens: string;
  /** Extrémité navigable : 'a', 'b' ou vide. */
  navigable: string;
  classeAsso: string;
  ligne?: number;
}
interface ModeleClasses {
  classes: ClasseUml[];
  liens: LienClasses[];
}
interface OptionsClasses {
  bdd?: boolean;
  methodes?: boolean;
  objets?: boolean;
}
interface EditeurClasses extends Editeur<ModeleClasses, OptionsClasses> {
  estCle(a: AttributClasse): boolean;
  ecrireMembre(a: AttributClasse): string;
  ecrireMethode(m: MethodeClasse): string;
  /** Lit les membres écrits dans le formulaire d'une classe. */
  lireMembres(
    texte: string,
    classe?: string,
  ): { attributs: AttributClasse[]; methodes: MethodeClasse[]; erreurs: ErreurLecture[] };
  estMultiplicite(t: string): boolean;
  LIBELLES: Record<GenreLienClasses, string>;
}

/* Interface : historique, disposition, canevas, formulaire ------------------- */

/** Instantanés du modèle (JSON) pour annuler et rétablir (historique.js). */
interface Historique {
  max: number;
  etats: string[];
  position: number;
  enregistrer(modele: unknown): boolean;
  peutAnnuler(): boolean;
  peutRetablir(): boolean;
  annuler(): unknown;
  retablir(): unknown;
  vider(modele?: unknown): void;
}
interface ConstructeurHistorique {
  new (max?: number): Historique;
  prototype: Historique;
}

interface Point {
  x: number;
  y: number;
}
/** Boîte : coin supérieur gauche, largeur l, hauteur h. */
interface Boite extends Point {
  l: number;
  h: number;
}
/** Nœud à placer (disposition.placer) : position facultative, complétée sur place. */
interface NoeudAPlacer {
  id: string;
  l: number;
  h: number;
  x?: number;
  y?: number;
}
/** Nœud pendant le placement (disposition.js) : x et y y sont lus après avoir été posés. */
interface NoeudPlace extends Boite {
  id: string;
}
interface OptionsPlacement {
  ecart?: number;
  iterations?: number;
  /** Replacer aussi les nœuds qui ont déjà une position. */
  tout?: boolean;
}
interface DispositionAtelier {
  /** Pose x et y sur place (les nœuds placés à la main ne bougent pas, sauf options.tout). */
  placer(noeuds: NoeudAPlacer[], liens: { a: string; b: string }[], options?: OptionsPlacement): void;
  separer(noeuds: Boite[], mobiles: Boite[], marge: number): void;
  arbre<T>(
    racines: T[],
    enfants: (n: T) => T[],
    taille: (n: T) => { l: number; h: number },
    options?: { ecartX?: number; ecartY?: number },
  ): Map<T, Point>;
  aligner(v: number): number;
  placeLibre(p: Point, boites: Boite[], dl: number, dh: number, px: number, py: number): Point;
  GRILLE: number;
}

type FormePointe = 'ouverte' | 'triangle' | 'pleine' | 'losange' | 'losange-plein';
interface GeometrieAtelier {
  bordRect(r: Boite, px: number, py: number): Point;
  dedans(r: Boite, x: number, y: number): boolean;
  sortieRect(r: Boite, x0: number, y0: number, x1: number, y1: number): Point;
  bordCercle(cx: number, cy: number, rayon: number, px: number, py: number): Point;
  longueur(x1: number, y1: number, x2: number, y2: number): number;
  pointSur(x1: number, y1: number, x2: number, y2: number, d: number, p?: number): Point;
  /** Tête de flèche au point (x2, y2), venant de (x1, y1). */
  pointe(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    forme: FormePointe | string,
    taille?: number,
  ): { d: string; recul: number; ouverte?: boolean };
  aligner(v: number): number;
  GRILLE: number;
}

/** Élément du dessin visé : un nœud (data-noeud) ou un lien (data-lien). */
interface SelectionCanevas {
  type: 'noeud' | 'lien';
  id: string;
}
interface CibleCanevas extends SelectionCanevas {
  element: Element;
}
/** Éléments à marquer d'une classe (surligne-<classe>). */
interface SurlignageCanevas {
  classe?: string;
  elements: Element[];
}
/** Geste en cours sur le canevas : déplacer la vue, un nœud, ou tirer un lien. */
type GesteCanevas =
  | { type: 'vue'; ex: number; ey: number; vx: number; vy: number }
  | { type: 'deplacer'; id: string; depart: Point; x0: number; y0: number; bouge: boolean }
  | { type: 'lier'; de: string; depart: Point };
/** Rappels et réglages du canevas, donnés par la vue. */
interface OptionsCanevas {
  lectureSeule?: boolean;
  libelle?: string;
  /** Hauteur en pixels pour une page à 16 px. */
  hauteur?: number;
  surSelection?(sel: SelectionCanevas | null): void;
  surDeplacer?(id: string, x: number, y: number): void;
  surFinGeste?(): void;
  /* null : retirés par Espace.verrouiller (quiz validé). */
  surDoubleClic?: ((c: SelectionCanevas | null, p: Point | null, e: Event) => void) | null;
  surLier?: ((de: string, vers: string) => void) | null;
  surSupprimer?: ((sel: SelectionCanevas) => void) | null;
  surClic?(c: CibleCanevas, e: PointerEvent): void;
  surEchap?(): void;
  /** Centre d'un nœud (départ du trait élastique en mode « lier »). */
  centre?(id: string): Point;
  /** Position d'un nœud mobile. */
  position?(id: string): Point;
}
/** Surface SVG commune aux vues en diagramme (canevas.js). */
interface Canevas {
  options: OptionsCanevas;
  id: string;
  vue: { x: number; y: number; echelle: number };
  selection: SelectionCanevas | null;
  /** 'normal', 'lier' (trait élastique), ou un mode propre à la vue ('message'…). */
  mode: string;
  maxEchelle?: number;
  racine: HTMLDivElement;
  svg: SVGSVGElement;
  fond: SVGRectElement;
  groupe: SVGGElement;
  fondMonde: SVGRectElement;
  /** Ce que la vue dessine. */
  monde: SVGGElement;
  /** Tracés provisoires (trait élastique). */
  dessus: SVGGElement;
  appliquerVue(): void;
  point(e: { clientX: number; clientY: number }): Point;
  versEcran(x: number, y: number): Point;
  zoomer(facteur: number, centre?: Point): void;
  ajuster(maxEchelle?: number, toutVoir?: boolean): void;
  vider(): void;
  selectionner(sel: SelectionCanevas | null, silencieux?: boolean): void;
  marquerSelection(): void;
  definirMode(mode: string): void;
  brancher(): void;
  surligner(liste: SurlignageCanevas[] | null | undefined): void;
  effacerSurlignage(): void;
}
interface ConstructeurCanevas {
  new (conteneur: Element, options?: OptionsCanevas): Canevas;
  prototype: Canevas;
}

/** Champ du formulaire flottant (formulaire.js). */
interface ChampFormulaire {
  nom: string;
  libelle: string;
  type?: 'texte' | 'zone' | 'choix' | 'case';
  valeur?: unknown;
  /** Choix : [valeur, libellé]. */
  options?: [string, string][];
  aide?: string;
  lignes?: number;
  placeholder?: string;
}
/** Valeurs saisies : texte, ou booléen pour une case. */
type ValeursFormulaire = Record<string, string | boolean>;
interface OptionsFormulaire<V = ValeursFormulaire> {
  /** Position (coordonnées de la fenêtre). */
  x?: number | null;
  y?: number | null;
  titre?: string;
  champs?: ChampFormulaire[];
  /** Renvoie une chaîne pour refuser (message). */
  surValider?(valeurs: V): string | void | undefined | null | boolean;
  /** Ajoute un bouton « Supprimer ». */
  surSupprimer?: (() => void) | null;
  /** Fermeture sans valider (Annuler, Échap). */
  surAnnuler?(): void;
  surFermer?(): void;
  actions?: { libelle: string; action(valeurs: V): void }[];
}
/** Formulaire affiché (formulaire.js). */
interface FormulaireOuvert {
  boite: HTMLDivElement;
  options: OptionsFormulaire<unknown>;
  appliquer(): boolean;
  surClicDehors(e: PointerEvent): void;
  recaler(): void;
}
interface FormulaireAtelier {
  ouvrir<V = ValeursFormulaire>(parent: Element, options: OptionsFormulaire<V>): HTMLDivElement | null;
  fermer(valider?: boolean): void;
  estOuvert(): boolean;
}

/* Vues (vues/*.js) --------------------------------------------------------------- */

/** Élément à marquer : cible d'un contrôle, d'un écart ou d'une annotation. */
interface SurlignageVue {
  cible: string;
  classe: string;
}
/** Ce que l'espace de travail (espace.js) donne à la vue. */
interface ContexteVue<M, O> {
  lectureSeule: boolean;
  options: O;
  /** Hauteur du dessin en pixels pour une page à 16 px. */
  hauteur?: number;
  editeur: Editeur<M, O>;
  /** Jeu de données SQL choisi par options.jeu. */
  jeu(): (JeuSql & { nom: string }) | null;
  /** Le modèle a changé ; fin = fin du geste (à garder dans l'historique). */
  modifie(m: M, fin: boolean): void;
  /** Mode « annoter » : clic sur un élément du dessin. */
  surClicElement?(cible: string, e?: Event): void;
}
/** Vue créée dans le panneau du dessin. */
interface InstanceVue<M> {
  canevas?: Canevas;
  afficher(modele: M, depart?: M): void;
  /** Boutons à placer dans la barre d'outils. */
  outils?(): HTMLElement[];
  surligner(liste: SurlignageVue[]): void;
  effacerSurlignage(): void;
  reorganiser?(): void;
  ajuster?(): void;
  focus?(): void;
  /** Vue « sql » : exécuter la requête (Ctrl+Entrée). */
  executer?(): void;
}
/** Vue d'un éditeur : interface de saisie et rendu statique (solution, quiz). */
interface Vue<M, O> {
  creer(conteneur: HTMLElement, ctx: ContexteVue<M, O>): InstanceVue<M>;
  statique(modele: M, options?: O): Element;
  /** Le dessin peut être réorganisé (bouton « Réorganiser »). */
  reorganisable?: boolean;
  /** Texte affiché quand le dessin est vide. */
  aideVide?: string;
  /** Nom de l'onglet du dessin (« Dessin » par défaut). */
  libelleVue?: string;
}

/* Vues : types internes ----------------------------------------------------------- */

/** vues/sequence.js : colonne d'un participant. */
interface ColonneSequence {
  x: number;
  l: number;
  cx: number;
  p: ParticipantSequence;
}
/** vues/sequence.js : cadre d'un fragment (y des séparateurs de sections). */
interface CadreSequence {
  e: FragmentSequence;
  y0: number;
  y1: number;
  sections: number[];
  prof: number;
}
/** vues/sequence.js : liste qui contient un message, et sa position. */
interface EmplacementMessage {
  liste: ElementSequence[];
  index: number;
  message: MessageSequence;
}
/** vues/cas.js : boîte d'un élément ; corps : le bonhomme d'un acteur, que visent les traits. */
interface BoiteCas extends Boite {
  ellipse: boolean;
  corps?: Boite;
}
/** vues/cas.js : taille d'un élément et son nom coupé en lignes. */
interface TailleCas {
  l: number;
  h: number;
  lignes: string[];
}
/** vues/classes.js : rectangle d'une classe sur le dessin. */
interface RectClasse extends Boite {
  hEntete: number;
  classe: ClasseUml;
}
/** vues/classes.js : classe à placer (x et y absents tant qu'elle n'a pas de place). */
interface NoeudClasse extends Boite {
  id: string;
  c: ClasseUml;
}
/** vues/classes.js : extrémité d'un lien, et le point d'où vient le trait (vx, vy). */
interface ExtremiteLien extends Point {
  vx: number;
  vy: number;
}

/* Sauvegarde (sauvegarde.js) ----------------------------------------------------- */

type StatutSauvegarde = 'local' | 'en-cours' | 'serveur' | 'erreur';
/** Travail des ateliers d'une page : navigateur, puis serveur local (td_results/). */
interface Sauvegarde {
  page: string;
  etats: Record<string, EtatTravail>;
  minuteries: Record<string, ReturnType<typeof setTimeout>>;
  enAttente: Record<string, { etat: EtatTravail; rappel?: (statut: StatutSauvegarde) => void }>;
  cle(id: string): string;
  charger(): Promise<Sauvegarde>;
  lireLocal(id: string): EtatTravail | null;
  lire(id: string): EtatTravail | null;
  enregistrer(id: string, etat: EtatTravail, rappel?: (statut: StatutSauvegarde) => void): void;
  envoyer(id: string, keepalive?: boolean): void;
  vider(keepalive?: boolean): void;
}
interface ConstructeurSauvegarde {
  new (page: string): Sauvegarde;
  prototype: Sauvegarde;
}

/* Espace de travail (espace.js) ------------------------------------------------------- */

/** exercice (défaut), exemple (non enregistré), lecture (dessin seul), annoter, quiz. */
type ModeEspace = 'exercice' | 'exemple' | 'lecture' | 'annoter' | 'quiz';
/** Remarque posée sur un élément du dessin (mode « annoter »). */
interface Annotation {
  cible: string;
  texte: string;
}
/** Erreur à repérer (mode « annoter ») ; texte en HTML. */
interface AttenduAnnoter {
  cible?: string;
  texte: string;
}
/** Données d'un atelier : bloc JSON de la page, ou question de quiz. */
interface ConfigAtelier {
  id?: string;
  editeur: string;
  mode?: ModeEspace;
  titre?: string;
  /** Texte (ou lignes) du départ et de la solution. */
  depart?: string | string[];
  solution?: string | string[];
  solution_source?: string;
  options?: OptionsAtelier;
  tests?: TestsAtelier;
  hauteur?: number;
  /** Vue affichée d'abord : dessin, les-deux ou texte. */
  vue?: string;
  /** Positions imposées : { nom: [x, y] }. */
  disposition?: Record<string, [number, number]>;
  attendu?: AttenduAnnoter[];
  papier?: TravailPapierSource;
  /** HTML. */
  consigne?: string;
  explication?: string;
  question_reponse?: string;
  enonce?: string;
  [cle: string]: unknown;
}
/** Ce que la page ou le quiz donne à l'espace. */
interface ContexteEspace {
  mode?: ModeEspace;
  etat?: EtatTravail | null;
  jeux?: Record<string, JeuSql>;
  sauvegarde?: Sauvegarde | null;
  page?: string;
  titrePage?: string;
  matiere?: string;
  niveau?: string;
  enonce?(): string;
  section?(): string;
  surChangement?(esp: Espace): void;
}
/** Correction structurée de l'IA (route atelier/corriger). */
interface CorrectionAtelier {
  note?: number | null;
  commentaire?: string;
  remarques?: { message: string; cible?: string; niveau?: string }[];
  date?: string;
  modele?: string;
  perimee?: boolean;
  [cle: string]: unknown;
}
/** Message affiché dans les résultats (contrôle, écart, remarque, test SQL). */
interface MessageResultat {
  message: string;
  cible?: string;
  niveau?: string;
  nature?: string;
}
/** Éditeur de la vue texte : celui de l'outil de quiz, ou une zone de texte simple. */
type EditeurTexteAtelier = Pick<EditeurCode, 'valeur' | 'definir' | 'focus' | 'saisie'> & {
  desactiver?(oui?: boolean): void;
};
type CleResultat = 'controles' | 'comparaison' | 'correction' | 'solution';
/** Travail lu par le quiz (Espace.lire). */
interface TravailQuiz {
  modele: unknown;
  texte: string;
  annotations: Annotation[];
  reponse: string;
}
interface Espace {
  racine: HTMLElement;
  config: ConfigAtelier;
  ctx: ContexteEspace;
  mode: ModeEspace;
  ed: Editeur;
  vueDef: Vue<unknown, OptionsAtelier>;
  vue: InstanceVue<unknown>;
  options: OptionsAtelier;
  lectureSeule: boolean;
  depart: unknown;
  solution?: unknown;
  solutionTexte: string | null;
  historique: Historique;
  erreursTexte: ErreurLecture[];
  resultats: Partial<Record<CleResultat, HTMLElement>>;
  papier: { etat: EtatTravail; erreurs: ErreurLecture[]; note: string } | null;
  etat: EtatTravail;
  modele: unknown;
  texte: string | null;
  texteActif?: boolean;
  editeurTexte?: EditeurTexteAtelier;
  vueCourante?: string;
  statutSauvegarde?: StatutSauvegarde;
  derniersControles?: MessageControle[];
  derniereComparaison?: Comparaison | null;
  ecartsVisibles?: boolean;
  minuterieFocus?: ReturnType<typeof setTimeout>;
  surEchapPlein?: (e: KeyboardEvent) => void;
  /* Éléments construits */
  boutonsVue?: Record<string, HTMLButtonElement>;
  bAnnuler?: HTMLButtonElement;
  bRetablir?: HTMLButtonElement;
  bSolution?: HTMLButtonElement;
  bFermerPlein?: HTMLButtonElement;
  barreOutils: HTMLDivElement;
  corps: HTMLDivElement;
  panDessin: HTMLDivElement;
  panTexte?: HTMLDivElement;
  bandeau: HTMLParagraphElement;
  aideVide?: HTMLParagraphElement;
  erreursZone?: HTMLUListElement;
  zoneAnnotations: HTMLDivElement;
  listeAnnotations?: HTMLOListElement;
  zoneReponse?: HTMLTextAreaElement;
  zoneResultats: HTMLDivElement;
  pied: HTMLDivElement;

  reconstruire(): void;
  erreurFatale(texte: string): void;
  construire(): void;
  construireTexte(): void;
  choisirVue(v: string, memoriser: boolean): void;
  depuisVue(modele: unknown, fin?: boolean): void;
  analyserTexte(initial: boolean): void;
  montrerErreursTexte(erreurs: ErreurLecture[]): void;
  allerLigne(n: number | undefined): void;
  annuler(): void;
  retablir(): void;
  remplacer(m: unknown): void;
  reinitialiser(): void;
  changement(): void;
  majBoutons(): void;
  enregistrer(): void;
  reprendrePapier(): void;
  majPied(): void;
  section(cle: CleResultat, titre: string, classe?: string): HTMLElement;
  fermerResultat(cle: CleResultat): void;
  listeMessages<T extends MessageResultat>(
    messages: T[],
    libelleDe: (m: T) => string,
    classeDe: (m: T) => string,
  ): HTMLUListElement;
  montrerCible(cible: string, classe: string): void;
  surlignagesCourants(): SurlignageVue[];
  surlignerTout(): void;
  verifier(silencieux?: boolean): void;
  evaluerAsynchrone(section: HTMLElement): Promise<ResultatEvaluation | null>;
  comparer(): void;
  basculerSolution(): void;
  afficherSolution(): void;
  construireAnnotations(): void;
  annoter(cible: string, e?: Event): void;
  dessinerAnnotations(): void;
  comparerAnnotations(s: HTMLElement): void;
  petitMenu(ancre: HTMLElement, items: ([string, () => void] | null)[]): Espace;
  menu(ancre: HTMLElement, e?: Event): void;
  menuClaude(ancre: HTMLElement, e?: Event): void;
  pleinEcran(): void;
  afficherCorrection(c: CorrectionAtelier): void;
  jeu(): (JeuSql & { nom: string }) | null;
  travailTexte(): string;
  verrouiller(): void;
  montrerCorrectionQuiz(): void;
  lire(): TravailQuiz;
}
interface ConstructeurEspace {
  new (racine: HTMLElement, config: ConfigAtelier, contexte?: ContexteEspace): Espace;
  prototype: Espace;
}

/* Claude (claude.js) ------------------------------------------------------------------- */

/** Question telle qu'on la décrit à l'IA, pour un atelier. */
interface ContexteQuestionAtelier {
  numero?: string;
  type: string;
  theme: string;
  enonce: string;
  details: string;
  reponse: string;
  corrigee: boolean;
  solution: string;
  explication: string;
}
interface ContexteAtelier {
  quiz: { titre: string; matiere: string; niveau: string };
  mode: ModeEspace;
  question: ContexteQuestionAtelier;
}
interface ClaudeAtelier {
  aide(esp: Espace): void;
  corriger(esp: Espace): void;
  contexte(esp: Espace): ContexteAtelier;
  demandeHorsLigne(esp: Espace, consigne: string): string;
}
/** demarrage.js : ce que partagent les ateliers d'une page. */
interface CommunPage {
  page: string;
  jeux: Record<string, JeuSql>;
  sauvegarde: Sauvegarde;
  infos: { titre: string; niveau: string; matiere: string };
}

/* Question « atelier » de l'outil de quiz (quiz.js) ---------------------------------- */

interface QuestionAtelier extends Question {
  editeur: string;
  depart?: string | string[];
  solution?: string | string[];
  options?: OptionsAtelier;
  tests?: TestsAtelier;
  titre?: string;
  hauteur?: number;
  vue?: string;
  disposition?: Record<string, [number, number]>;
  attendu?: AttenduAnnoter[];
  /** « annoter » ; sinon l'espace est en mode « quiz ». */
  mode?: string;
  /** Score de comparaison à partir duquel la réponse compte juste (1 par défaut). */
  seuil?: number;
}
/** Zone de réponse d'une question « atelier ». */
interface WidgetAtelier extends Widget<TravailQuiz> {
  espace: Espace;
}

/** Modèle dont les éléments ont une position (disposition imposée par la configuration). */
interface PositionNommee {
  nom: string;
  x?: number;
  y?: number;
}
interface ModeleDispose {
  classes?: PositionNommee[];
  noeuds?: PositionNommee[];
  cas?: PositionNommee[];
  acteurs?: PositionNommee[];
}
