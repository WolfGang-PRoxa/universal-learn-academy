/* ==========================================================================
   Espace de données ula : catalogue, profils, cursus (studies/_outils/ula)
   --------------------------------------------------------------------------
   ula/                               racine des données
     explore/<domaine>/<cours>/       catalogue, en lecture seule (ula-cours.json)
     <profil>/                        espace d'un utilisateur (ula-profil.json)
       <cursus libre>/<cours>/        lien vers un cours du catalogue (ula-lien.json)
         quiz_results/ td_results/    sa progression, à côté du lien
         TP/ …                        son travail

   Tout ce que l'utilisateur produit s'écrit dans son espace, jamais dans
   explore/ : une mise à jour d'un cours ne touche pas à son travail.

   Module sans dépendance (Node seul) : utilisé par le serveur local
   (_outils/quiz/serveur, extension _outils/ula/serveur/extension.js) et par
   l'application installée (app/src). Les chemins relatifs sont en « / ».
   ========================================================================== */

import fs = require('fs');
import os = require('os');
import path = require('path');
import langue = require('../../quiz/serveur/lib/langue');
import type { Cours, FicheProfil, Lien, NoeudCursus, Profil } from './types';

const { tr } = langue;

const FICHE_COURS = 'ula-cours.json';
const FICHE_PROFIL = 'ula-profil.json';
const FICHE_LIEN = 'ula-lien.json';
const EXPLORE = 'explore';
const DOSSIER_PAR_DEFAUT = 'Cours suivis';

// Noms réservés à la racine (jamais des profils)
const RESERVES = new Set([
  'explore',
  '_outils',
  'app',
  'node_modules',
  'propositions',
  'soumissions',
  'soumissions-recues',
]);
// Dossiers de travail : jamais parcourus pour trouver des liens ou des sous-dossiers de cursus
const TRAVAIL = new Set([
  'quiz_results',
  'td_results',
  'generated_courses',
  'generated_quizzes',
  'TP',
  'DM',
  'node_modules',
  '__pycache__',
  '__MACOSX',
]);

/* -- Petits utilitaires ------------------------------------------------------ */

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- JSON lu tel quel, vérifié par l'appelant
function lireJson(f: string): any {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch (e) {
    return null;
  }
}

function ecrireJson(f: string, objet: unknown): void {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = f + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(objet, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, f);
}

function rel(racine: string, abs: string): string {
  return path.relative(racine, abs).split(path.sep).join('/');
}

function dans(parent: string, abs: string): boolean {
  const r = path.relative(parent, abs);
  return r === '' || (!r.startsWith('..') && !path.isAbsolute(r));
}

function aujourdhui(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Nom de dossier acceptable (profil, dossier de cursus) : renvoie le nom nettoyé ou lève une erreur. */
const QUOI_EN: Record<string, string> = {
  nom: 'name',
  "nom d'utilisateur": 'user name',
  'nom du dossier': 'folder name',
};
function nomValide(nom: unknown, quoi = 'nom'): string {
  const q = QUOI_EN[quoi] || quoi;
  const n = String(nom == null ? '' : nom)
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
  if (!n) throw new Error(tr(`Le ${quoi} est vide.`, `The ${q} is empty.`));
  if (n.length > 60)
    throw new Error(
      tr(`Le ${quoi} est trop long (60 caractères au plus).`, `The ${q} is too long (60 characters at most).`),
    );
  // Caractères interdits dans un nom de dossier, caractères de contrôle compris
  // eslint-disable-next-line no-control-regex
  if (/[\\/:*?"<>|\x00-\x1f]/.test(n))
    throw new Error(
      tr(`Le ${quoi} ne peut pas contenir \\ / : * ? " < > |.`, `The ${q} cannot contain \\ / : * ? " < > |.`),
    );
  if (/^\.|\.$/.test(n) || n === '.' || n === '..')
    throw new Error(
      tr(`Le ${quoi} ne peut ni commencer ni finir par un point.`, `The ${q} cannot start or end with a dot.`),
    );
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(n))
    throw new Error(tr(`« ${n} » est un nom réservé par Windows.`, `“${n}” is a name reserved by Windows.`));
  return n;
}

/** Nom d'utilisateur de la session (Windows ou Linux), pour préremplir le premier profil. */
function nomSession(): string {
  let n: string;
  try {
    n = os.userInfo().username;
  } catch (e) {
    n = process.env.USERNAME || process.env.USER || '';
  }
  n = String(n)
    .replace(/[\\/:*?"<>|]/g, '')
    .trim();
  return n || 'moi';
}

/* -- Catalogue (explore/) ---------------------------------------------------- */

/** Cours présents dans explore/ : [{ id, domaine, chemin, fiche }] */
function cours(racine: string): Cours[] {
  const res: Cours[] = [];
  const base = path.join(racine, EXPLORE);
  let domaines;
  try {
    domaines = fs
      .readdirSync(base, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith('.') && d.name !== 'packs' && d.name !== 'cursus');
  } catch (e) {
    return res;
  }
  for (const d of domaines) {
    let ids;
    try {
      ids = fs
        .readdirSync(path.join(base, d.name), { withFileTypes: true })
        .filter((x) => x.isDirectory() && !x.name.startsWith('.'));
    } catch (e) {
      continue;
    }
    for (const x of ids) {
      const fiche = lireJson(path.join(base, d.name, x.name, FICHE_COURS));
      if (!fiche) continue;
      res.push({ id: x.name, domaine: d.name, chemin: `${EXPLORE}/${d.name}/${x.name}`, fiche });
    }
  }
  return res.sort(
    (a, b) =>
      a.domaine.localeCompare(b.domaine, 'fr') ||
      String(a.fiche.niveau || '').localeCompare(String(b.fiche.niveau || ''), 'fr') ||
      String(a.fiche.titre).localeCompare(String(b.fiche.titre), 'fr'),
  );
}

function coursParId(racine: string, id: string): Cours | null {
  return cours(racine).find((c) => c.id === id) || null;
}

/** « explore/<domaine>/<id>/reste » -> { domaine, id, reste } ou null */
function coursDuChemin(cheminRelatif: string): { domaine: string; id: string; reste: string } | null {
  const m = /^explore\/([^/]+)\/([^/]+)(?:\/(.*))?$/.exec(String(cheminRelatif).replace(/\\/g, '/'));
  return m ? { domaine: m[1], id: m[2], reste: m[3] || '' } : null;
}

/* -- Profils ------------------------------------------------------------------ */

/** Profils de la racine : [{ nom, dossier, fiche }] */
function profils(racine: string): Profil[] {
  let entrees;
  try {
    entrees = fs.readdirSync(racine, { withFileTypes: true });
  } catch (e) {
    return [];
  }
  return entrees
    .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !RESERVES.has(e.name.toLowerCase()))
    .map((e) => ({
      nom: e.name,
      dossier: path.join(racine, e.name),
      fiche: lireJson(path.join(racine, e.name, FICHE_PROFIL)) as FicheProfil,
    }))
    .filter((p) => p.fiche)
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
}

function profil(racine: string, nom: string): Profil | null {
  return profils(racine).find((p) => p.nom === nom) || null;
}

function creerProfil(racine: string, nom: unknown): string {
  const n = nomValide(nom, "nom d'utilisateur");
  if (RESERVES.has(n.toLowerCase())) throw new Error(tr(`« ${n} » est réservé.`, `“${n}” is reserved.`));
  const d = path.join(racine, n);
  if (fs.existsSync(path.join(d, FICHE_PROFIL)))
    throw new Error(tr(`Le profil « ${n} » existe déjà.`, `The profile “${n}” already exists.`));
  const existant = (() => {
    try {
      return fs.readdirSync(racine);
    } catch (e) {
      return [];
    }
  })();
  if (existant.some((x) => x.toLowerCase() === n.toLowerCase() && x !== n))
    throw new Error(
      tr(`Un dossier « ${n} » existe déjà (autre casse).`, `A folder “${n}” already exists (different case).`),
    );
  ecrireJson(path.join(d, FICHE_PROFIL), { format: 'ula-profil-1', nom: n, cree: aujourdhui() });
  oublierCache();
  return n;
}

function renommerProfil(racine: string, ancien: string, nouveau: unknown): string {
  const p = profil(racine, ancien);
  if (!p) throw new Error(tr(`Profil introuvable : ${ancien}`, `Profile not found: ${ancien}`));
  const n = nomValide(nouveau, "nom d'utilisateur");
  if (n === ancien) return n;
  if (RESERVES.has(n.toLowerCase())) throw new Error(tr(`« ${n} » est réservé.`, `“${n}” is reserved.`));
  const cible = path.join(racine, n);
  const casse = n.toLowerCase() === ancien.toLowerCase();
  if (!casse && fs.existsSync(cible))
    throw new Error(tr(`Un dossier « ${n} » existe déjà.`, `A folder “${n}” already exists.`));
  if (casse) {
    const tmp = path.join(racine, n + '.renommage-' + process.pid);
    fs.renameSync(p.dossier, tmp);
    fs.renameSync(tmp, cible);
  } else {
    fs.renameSync(p.dossier, cible);
  }
  const fiche = Object.assign({}, p.fiche, { nom: n });
  ecrireJson(path.join(cible, FICHE_PROFIL), fiche);
  // Le profil actif suit le renommage
  const memo = lireMemo();
  for (const k of Object.keys(memo)) if (memo[k] === ancien && path.resolve(k) === path.resolve(racine)) memo[k] = n;
  ecrireMemo(memo);
  oublierCache();
  return n;
}

/**
 * Supprime un profil et tout son espace (cursus, progression, travail), sans retour.
 * confirmation : le nom du profil, retapé par l'utilisateur (garde-fou côté serveur
 * en plus de celui de l'interface).
 */
function supprimerProfil(racine: string, nom: unknown, confirmation: unknown): string {
  const p = profil(racine, String(nom));
  if (!p) throw new Error(tr(`Profil introuvable : ${nom}`, `Profile not found: ${nom}`));
  if (String(confirmation == null ? '' : confirmation).trim() !== p.nom)
    throw new Error(
      tr(
        `Le nom saisi ne correspond pas au profil « ${p.nom} » : rien n'a été supprimé.`,
        `The name typed does not match the profile “${p.nom}”: nothing was deleted.`,
      ),
    );
  // Un dossier direct de la racine, jamais la racine ni un dossier réservé
  if (path.dirname(path.resolve(p.dossier)) !== path.resolve(racine) || RESERVES.has(p.nom.toLowerCase()))
    throw new Error(tr('Ce dossier ne peut pas être supprimé.', 'This folder cannot be deleted.'));
  fs.rmSync(p.dossier, { recursive: true, force: true, maxRetries: 3 });
  // Plus de profil actif s'il s'agissait de lui
  const memo = lireMemo();
  const cle = path.resolve(racine);
  if (memo[cle] === p.nom) {
    delete memo[cle];
    ecrireMemo(memo);
  }
  oublierCache();
  return p.nom;
}

/* Profil actif : mémorisé sur le poste (pas dans la racine, qui peut être partagée
   par git), par racine. Sans choix, le seul profil existant. */

function fichierMemo(): string {
  const local = process.env.LOCALAPPDATA || process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache');
  return path.join(local, 'studies-quiz', 'ula-profil-actif.json');
}
/** Profil actif de chaque racine (chemin absolu → nom). */
function lireMemo(): Record<string, string> {
  return lireJson(fichierMemo()) || {};
}
function ecrireMemo(m: Record<string, string>): void {
  try {
    ecrireJson(fichierMemo(), m);
  } catch (e) {
    /* lecture seule : tant pis */
  }
}

function profilActif(racine: string): string | null {
  const liste = profils(racine);
  const memo = lireMemo()[path.resolve(racine)];
  if (memo && liste.some((p) => p.nom === memo)) return memo;
  return liste.length === 1 ? liste[0].nom : null;
}

function choisirProfil(racine: string, nom: string | null): string | null {
  if (nom !== null && !profil(racine, nom))
    throw new Error(tr(`Profil introuvable : ${nom}`, `Profile not found: ${nom}`));
  const memo = lireMemo();
  if (nom === null) delete memo[path.resolve(racine)];
  else memo[path.resolve(racine)] = nom;
  ecrireMemo(memo);
  return nom;
}

/* -- Cursus : dossiers libres et liens vers les cours ------------------------- */

let cache: { cle: string; date: number; arbre: NoeudCursus } | null = null;
function oublierCache(): void {
  cache = null;
}

/** Arbre du cursus d'un profil : dossiers, liens vers des cours, cours personnels. */
function arbre(racine: string, nomProfil: string): NoeudCursus | null {
  const p = profil(racine, nomProfil);
  if (!p) return null;
  const cle = path.resolve(p.dossier);
  if (cache && cache.cle === cle && Date.now() - cache.date < 3000) return cache.arbre;
  const parcourir = (dossier: string, profondeur: number): NoeudCursus => {
    const noeud: NoeudCursus = {
      nom: path.basename(dossier),
      chemin: rel(racine, dossier),
      type: 'dossier',
      enfants: [],
    };
    const lien = lireJson(path.join(dossier, FICHE_LIEN));
    if (lien && lien.cours)
      return Object.assign(noeud, { type: 'lien' as const, cours: String(lien.cours), ajoute: lien.ajoute || null });
    let entrees: fs.Dirent[];
    try {
      entrees = fs.readdirSync(dossier, { withFileTypes: true });
    } catch (e) {
      return noeud;
    }
    const noms = entrees.filter((e) => e.isDirectory()).map((e) => e.name);
    if (profondeur > 0 && (noms.includes('generated_courses') || noms.includes('generated_quizzes')))
      return Object.assign(noeud, { type: 'perso' as const });
    noeud.fichiers = entrees.filter((e) => e.isFile() && !e.name.startsWith('.') && e.name !== FICHE_PROFIL).length;
    if (profondeur >= 6) return noeud;
    for (const n of noms.sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }))) {
      if (n.startsWith('.') || n.startsWith('_') || TRAVAIL.has(n)) continue;
      noeud.enfants.push(parcourir(path.join(dossier, n), profondeur + 1));
    }
    return noeud;
  };
  const a = parcourir(p.dossier, 0);
  a.type = 'profil';
  // Blocs de la racine dans l'ordre choisi sur l'accueil (blockOrder), les autres ensuite
  a.enfants = sortByBlockOrder(a.enfants, blockOrder(p));
  // Un dossier sans aucun cours dans son sous-arbre (documents, travaux…) est montré
  // replié : seuls les dossiers du cursus se déplient
  (function elaguer(n: NoeudCursus): boolean {
    let cours = n.type === 'lien' || n.type === 'perso';
    for (const e of n.enfants || []) if (elaguer(e)) cours = true;
    if (n.type === 'dossier' && !cours && n.enfants.length) {
      n.sousDossiers = n.enfants.length;
      n.enfants = [];
    }
    return cours;
  })(a);
  cache = { cle, date: Date.now(), arbre: a };
  return a;
}

/* -- Ordre des blocs du cursus (2.14.1) --------------------------------------
   Présentation seulement : l'ordre des dossiers de la racine de l'espace (L1, L2,
   L3…) tel que l'utilisateur l'a choisi sur l'accueil. Il est gardé dans la fiche
   du profil (ula-profil.json, blockOrder : noms de dossiers), qui suit la
   synchronisation git de l'espace. Un dossier absent de la liste vient après les
   autres, dans l'ordre alphabétique ; les fichiers et dossiers ne bougent pas. */

function blockOrder(p: Profil | null): string[] {
  const order = p && p.fiche && p.fiche.blockOrder;
  return Array.isArray(order) ? order.filter((n: unknown) => typeof n === 'string') : [];
}

function sortByBlockOrder(children: NoeudCursus[], order: string[]): NoeudCursus[] {
  const rank = new Map(order.map((name, i) => [name, i]));
  return children
    .map((child, i) => ({ child, i }))
    .sort((x, y) => {
      const rx = rank.get(x.child.nom) ?? Infinity;
      const ry = rank.get(y.child.nom) ?? Infinity;
      return rx === ry ? x.i - y.i : rx - ry;
    })
    .map((x) => x.child);
}

/** Enregistre l'ordre des blocs de la racine de l'espace ; renvoie la liste gardée. */
function setBlockOrder(racine: string, nomProfil: string, names: unknown): string[] {
  const p = profil(racine, nomProfil);
  if (!p) throw new Error(tr(`Profil introuvable : ${nomProfil}`, `Profile not found: ${nomProfil}`));
  if (!Array.isArray(names)) throw new Error(tr('Ordre des blocs invalide.', 'Invalid block order.'));
  const existing = new Set(
    fs
      .readdirSync(p.dossier, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name),
  );
  const order = [...new Set(names.map(String))].filter((n) => existing.has(n));
  const fiche: FicheProfil = Object.assign({}, p.fiche, { blockOrder: order });
  if (!order.length) delete fiche.blockOrder;
  ecrireJson(path.join(p.dossier, FICHE_PROFIL), fiche);
  oublierCache();
  return order;
}

/** Un dossier de la racine change de nom : il garde sa place dans l'ordre des blocs. */
function renameInBlockOrder(p: Profil, oldName: string, newName: string): void {
  const order = blockOrder(p);
  const i = order.indexOf(oldName);
  if (i < 0) return;
  order[i] = newName;
  ecrireJson(path.join(p.dossier, FICHE_PROFIL), Object.assign({}, p.fiche, { blockOrder: order }));
}

/** Liens d'un profil vers les cours : [{ cours, chemin }] (chemin relatif à la racine) */
function liens(racine: string, nomProfil: string): Lien[] {
  const res: Lien[] = [];
  const a = arbre(racine, nomProfil);
  (function p(n: Pick<NoeudCursus, 'enfants'> & Partial<NoeudCursus>) {
    if (n.type === 'lien') res.push({ cours: String(n.cours), chemin: String(n.chemin) });
    for (const e of n.enfants || []) p(e);
  })(a || { enfants: [] });
  return res.sort((x, y) => x.chemin.localeCompare(y.chemin, 'fr'));
}

/** Chemin (absolu) d'un dossier de cursus, vérifié dans l'espace du profil. */
function dossierDuProfil(racine: string, nomProfil: string, cheminRelatif: unknown): { p: Profil; abs: string } {
  const p = profil(racine, nomProfil);
  if (!p) throw new Error(tr('Aucun profil choisi.', 'No profile selected.'));
  const abs = path.resolve(racine, String(cheminRelatif || nomProfil));
  if (!dans(p.dossier, abs))
    throw new Error(tr("Chemin hors de l'espace du profil.", "Path outside the profile's space."));
  return { p, abs };
}

function slug(texte: unknown): string {
  return (
    String(texte)
      .normalize('NFC')
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60) || 'cours'
  );
}

/** Dossier de travail d'un cours pour un profil : le premier lien trouvé ; sinon, avec
    creer, un lien est ajouté dans « Cours suivis ». Renvoie le chemin absolu ou null. */
function lienDuCours(racine: string, nomProfil: string | null, id: string, { creer = false } = {}): string | null {
  if (!nomProfil) return null;
  const l = liens(racine, nomProfil).find((x) => x.cours === id);
  if (l) return path.resolve(racine, l.chemin);
  if (!creer) return null;
  const c = coursParId(racine, id);
  const r = ajouterCours(racine, nomProfil, id, path.posix.join(nomProfil, DOSSIER_PAR_DEFAUT), c ? c.fiche.titre : id);
  return path.resolve(racine, r);
}

/** Ajoute un cours du catalogue dans un dossier du cursus ; renvoie le chemin du lien. */
function ajouterCours(racine: string, nomProfil: string, id: string, dossierCible: unknown, nom?: unknown): string {
  if (!/^[a-z0-9][a-z0-9-]{0,80}$/.test(String(id)))
    throw new Error(tr('Identifiant de cours invalide.', 'Invalid course identifier.'));
  const { abs } = dossierDuProfil(racine, nomProfil, dossierCible);
  const c = coursParId(racine, id);
  const n = nomValide(nom || (c ? slug(c.fiche.titre) : id), 'nom du dossier');
  let cible = path.join(abs, n);
  for (let i = 2; fs.existsSync(cible); i++) cible = path.join(abs, `${n} (${i})`);
  ecrireJson(path.join(cible, FICHE_LIEN), { format: 'ula-lien-1', cours: id, ajoute: aujourdhui() });
  oublierCache();
  return rel(racine, cible);
}

/** Ajoute les cours d'un pack dans un dossier du cursus (créé au besoin à la racine de
    l'espace) ; un cours déjà dans le cursus, où qu'il soit, n'est ni déplacé ni dupliqué. */
function ajouterPack(
  racine: string,
  nomProfil: string,
  ids: string[],
  nomDossier: unknown,
  titres: Record<string, string> = {},
): { dossier: string; ajoutes: string[]; presents: string[] } {
  const p = profil(racine, nomProfil);
  if (!p) throw new Error(tr('Aucun profil choisi.', 'No profile selected.'));
  const n = nomValide(nomDossier, 'nom du dossier');
  const dossier = path.join(p.dossier, n);
  if (fs.existsSync(path.join(dossier, FICHE_LIEN)))
    throw new Error(
      tr(
        `« ${n} » est déjà un cours : choisir un autre nom de dossier.`,
        `“${n}” is already a course: choose another folder name.`,
      ),
    );
  fs.mkdirSync(dossier, { recursive: true });
  oublierCache();
  const deja = new Set(liens(racine, nomProfil).map((l) => l.cours));
  const ajoutes: string[] = [],
    presents: string[] = [];
  for (const id of ids) {
    if (deja.has(id)) {
      presents.push(id);
      continue;
    }
    ajouterCours(racine, nomProfil, id, rel(racine, dossier), titres[id] ? slug(titres[id]) : null);
    deja.add(id);
    ajoutes.push(id);
  }
  oublierCache();
  return { dossier: rel(racine, dossier), ajoutes, presents };
}

function creerDossier(racine: string, nomProfil: string, parent: unknown, nom: unknown): string {
  const { abs } = dossierDuProfil(racine, nomProfil, parent);
  if (fs.existsSync(path.join(abs, FICHE_LIEN)))
    throw new Error(
      tr('Un cours ne contient pas de dossier de cursus.', 'A course cannot contain a curriculum folder.'),
    );
  const cible = path.join(abs, nomValide(nom, 'nom du dossier'));
  if (fs.existsSync(cible)) throw new Error(tr('Ce dossier existe déjà.', 'This folder already exists.'));
  fs.mkdirSync(cible, { recursive: true });
  oublierCache();
  return rel(racine, cible);
}

function renommer(racine: string, nomProfil: string, chemin: unknown, nom: unknown): string {
  const { p, abs } = dossierDuProfil(racine, nomProfil, chemin);
  if (path.resolve(abs) === path.resolve(p.dossier))
    throw new Error(tr('Pour renommer le profil, passer par les profils.', 'To rename the profile, use the profiles.'));
  const cible = path.join(path.dirname(abs), nomValide(nom, 'nom du dossier'));
  if (cible === abs) return rel(racine, abs);
  if (fs.existsSync(cible) && cible.toLowerCase() !== abs.toLowerCase())
    throw new Error(tr('Un dossier porte déjà ce nom.', 'A folder already has this name.'));
  fs.renameSync(abs, cible);
  if (path.resolve(path.dirname(abs)) === path.resolve(p.dossier))
    renameInBlockOrder(p, path.basename(abs), path.basename(cible));
  oublierCache();
  return rel(racine, cible);
}

function deplacer(racine: string, nomProfil: string, chemin: unknown, versDossier: unknown): string {
  const { p, abs } = dossierDuProfil(racine, nomProfil, chemin);
  const { abs: dest } = dossierDuProfil(racine, nomProfil, versDossier);
  if (path.resolve(abs) === path.resolve(p.dossier))
    throw new Error(tr('Le profil ne se déplace pas.', 'The profile cannot be moved.'));
  if (dans(abs, dest))
    throw new Error(tr('Un dossier ne peut pas aller dans lui-même.', 'A folder cannot go inside itself.'));
  if (fs.existsSync(path.join(dest, FICHE_LIEN)))
    throw new Error(tr('On ne range rien dans un cours.', 'Nothing can be put inside a course.'));
  const cible = path.join(dest, path.basename(abs));
  if (fs.existsSync(cible))
    throw new Error(
      tr(
        'La destination contient déjà un élément de ce nom.',
        'The destination already contains an item with this name.',
      ),
    );
  fs.mkdirSync(dest, { recursive: true });
  fs.renameSync(abs, cible);
  oublierCache();
  return rel(racine, cible);
}

/** Retire un dossier de cursus vide, ou un lien sans travail enregistré. Le travail
    n'est jamais effacé : un dossier qui en contient est refusé. */
function retirer(racine: string, nomProfil: string, chemin: unknown): void {
  const { p, abs } = dossierDuProfil(racine, nomProfil, chemin);
  if (path.resolve(abs) === path.resolve(p.dossier))
    throw new Error(tr('Le profil ne se retire pas ici.', 'The profile cannot be removed here.'));
  const restes: string[] = [];
  (function lister(d: string) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) lister(f);
      else if (!(e.name === FICHE_LIEN && d === abs)) restes.push(rel(abs, f));
    }
  })(abs);
  if (restes.length)
    throw new Error(
      tr(
        `Ce dossier contient ${restes.length} fichier(s) de travail (${restes.slice(0, 3).join(', ')}${restes.length > 3 ? '…' : ''}) : le vider ou le déplacer d'abord.`,
        `This folder contains ${restes.length} work file(s) (${restes.slice(0, 3).join(', ')}${restes.length > 3 ? '…' : ''}): empty or move it first.`,
      ),
    );
  fs.rmSync(abs, { recursive: true });
  oublierCache();
}

/* -- Dossier de travail d'une page ------------------------------------------------ */

/** Dossier de travail d'une page (voir travailDePage). */
interface TravailDePage {
  dossier: string | null;
  cours: string | null;
  profil?: string;
  aCreer?: boolean;
  raison?: string;
}

/**
 * Dossier où s'écrit le travail lié à une page (tentatives, td_results, quiz générés).
 * - page du catalogue (explore/<d>/<id>/…) : le dossier du lien vers ce cours dans
 *   l'espace du profil actif (créé au besoin avec creer) ; null sans profil ;
 * - autre page (espace d'un profil, démonstrations de _outils) : son dossier, ou le
 *   dossier parent pour une page de generated_courses / generated_quizzes.
 */
function travailDePage(
  racine: string,
  abs: string,
  { creer = false, profil: nom }: { creer?: boolean; profil?: string | null } = {},
): TravailDePage {
  const c = coursDuChemin(rel(racine, abs));
  if (c && dans(racine, abs)) {
    const p = nom === undefined ? profilActif(racine) : nom;
    if (!p)
      return {
        dossier: null,
        cours: c.id,
        raison: tr(
          "Aucun profil choisi : le choisir (ou le créer) sur l'accueil.",
          'No profile selected: choose (or create) one on the home page.',
        ),
      };
    const d = lienDuCours(racine, p, c.id, { creer });
    return { dossier: d, cours: c.id, profil: p, aCreer: !d };
  }
  const d = path.dirname(abs);
  return { dossier: /^generated_/.test(path.basename(d)) ? path.dirname(d) : d, cours: null };
}

export = {
  FICHE_COURS,
  FICHE_PROFIL,
  FICHE_LIEN,
  EXPLORE,
  DOSSIER_PAR_DEFAUT,
  RESERVES,
  lireJson,
  ecrireJson,
  nomValide,
  nomSession,
  slug,
  cours,
  coursParId,
  coursDuChemin,
  profils,
  profil,
  creerProfil,
  renommerProfil,
  supprimerProfil,
  profilActif,
  choisirProfil,
  arbre,
  setBlockOrder,
  liens,
  lienDuCours,
  ajouterCours,
  ajouterPack,
  creerDossier,
  renommer,
  deplacer,
  retirer,
  travailDePage,
  oublierCache,
};
