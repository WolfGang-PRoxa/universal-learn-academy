/* Soumissions reçues, chez l'administrateur du catalogue (son installation, avec le
   jeton d'administration du service de soumission enregistré dans les paramètres).

   - lister / detail : les soumissions du service (cloudflare/, routes /v1/admin/…) ;
   - analyser : télécharge l'archive dans <racine>/soumissions-recues/<id>/, relance
     les contrôles et les trois vérificateurs sur les pages extraites, puis fait relire
     le cours par l'IA choisie (Claude, Codex ou Gemini, sans relais vers une autre),
     qui rend une recommandation (accepter, corriger, refuser) ; le verdict est rangé
     sur le poste et envoyé au service (état « en analyse »). Les analyses passent une
     à une, dans une file ;
   - decider : accepter (en mode dépôt, le cours entre dans explore/ par
     app/scripts/accepter-proposition.mjs) ou refuser, avec un message pour l'auteur ;
   - bloquer : refuse les prochaines soumissions de cette installation.

   Sortes (type) : cours (ci-dessus) ; pack et cursus, acceptés en mode dépôt par
   `node app/scripts/catalogue.mjs importer` (explore/packs/, explore/cursus/) ; sources
   (cours de profs bruts) : « accepter » veut dire que l'administrateur en génère une
   alternative, qu'il peut relier ensuite (décision « relier » : { cours, titre }).
   Seuls les cours s'analysent par l'IA.

   Rien n'est jamais accepté sans une décision de l'administrateur. Le jeton vient de
   l'environnement (ULA_ADMIN_JETON, posé par l'application) ou de definirJeton(). */

import fs = require('fs');
import path = require('path');
import childProcess = require('child_process');
import langue = require('../../quiz/serveur/lib/langue');
import chemins = require('../../quiz/serveur/lib/chemins');
import envoi = require('./envoi');
import proposition = require('./proposition');
import soumission = require('./soumission');
import zip = require('./zip');
import type { EtatEtape, FicheSoumission } from './types';
import type { EvenementIa } from '../../quiz/serveur/types';

const { spawnSync } = childProcess;
const { tr } = langue;
const { OUTILS } = chemins;

/** Options des appels au service (fetch, modules remplaçables dans les tests). */
interface Options {
  fetch?: typeof fetch;
  executer?: typeof import('../../quiz/serveur/lib/executer');
  claude?: typeof import('../../quiz/serveur/lib/claude');
}

interface OptionsAppel extends Options {
  methode?: string;
  corps?: unknown;
  /** Réponse binaire (archive). */
  brut?: boolean;
}

/** Une soumission vue par le service (routes /v1/admin/…). */
interface SoumissionRecue {
  id: string;
  type?: string;
  etat?: string;
  fiche?: FicheSoumission;
  manifeste?: { fiche?: FicheSoumission; [cle: string]: unknown };
  [cle: string]: unknown;
}

/** Une vérification refaite sur ce poste. */
interface Verification {
  id: string;
  etat: EtatEtape;
  detail: string[];
}

/** Verdict de l'IA. */
interface Verdict {
  recommandation: string;
  resume: string;
  details: string[];
  note: number | null;
}

/** Ce qui est gardé sur le poste pour une soumission reçue (local.json). */
interface Local {
  analyse?: unknown;
  decision?: { resultat?: unknown; [cle: string]: unknown };
  erreur?: unknown;
  bloquee?: string;
  [cle: string]: unknown;
}

/** Une analyse dans la file. */
interface EnFile {
  id: string;
  fournisseur: string;
  etape: string;
}

/** Corps d'une décision de l'administrateur. */
interface Decision {
  decision?: string;
  message?: unknown;
  type?: string;
  domaine?: unknown;
  id?: unknown;
  pack?: unknown;
  remplacer?: unknown;
  cours?: unknown;
  titre?: unknown;
}

const DOSSIER = 'soumissions-recues';
const ID = /^[0-9]{8}-[0-9a-f]{8}$/;
const RECOMMANDATIONS = ['accepter', 'corriger', 'refuser'];

let jetonMemoire: string | null = null;
function definirJeton(j: unknown): void {
  jetonMemoire = j ? String(j).trim() : '';
}
function jeton(): string {
  return jetonMemoire !== null ? jetonMemoire : process.env.ULA_ADMIN_JETON || '';
}
function configure(): boolean {
  return Boolean(jeton());
}

function verifierId(id: unknown): string {
  if (!ID.test(String(id))) throw new Error(tr('Soumission inconnue.', 'Unknown submission.'));
  return String(id);
}

async function appel(route: string, options: OptionsAppel = {}): Promise<unknown> {
  if (!configure()) throw new Error(tr('Aucun jeton d’administration enregistré.', 'No administration token saved.'));
  const f = options.fetch || fetch;
  const r = await f(envoi.service() + '/v1/admin/' + route, {
    method: options.methode || 'GET',
    headers: Object.assign(
      { Authorization: 'Bearer ' + jeton() },
      options.corps ? { 'Content-Type': 'application/json' } : {},
    ),
    body: options.corps ? JSON.stringify(options.corps) : undefined,
    signal: AbortSignal.timeout(options.brut ? 120000 : 20000),
  });
  if (r.status === 401) throw new Error(tr('Jeton d’administration refusé.', 'Administration token refused.'));
  if (options.brut) {
    if (!r.ok) throw new Error(tr(`Le service a répondu ${r.status}.`, `The service answered ${r.status}.`));
    return Buffer.from(await r.arrayBuffer());
  }
  const d = (await r.json().catch(() => ({}))) as { erreur?: string };
  if (!r.ok) throw new Error(d.erreur || tr(`Le service a répondu ${r.status}.`, `The service answered ${r.status}.`));
  return d;
}

/* Rangement sur le poste ------------------------------------------------------------- */

function dossierDe(racine: string, id: string): string {
  return path.join(racine, DOSSIER, verifierId(id));
}
function lireLocal(racine: string, id: string): Local {
  try {
    return JSON.parse(fs.readFileSync(path.join(dossierDe(racine, id), 'local.json'), 'utf8'));
  } catch (e) {
    return {};
  }
}
function ecrireLocal(racine: string, id: string, maj: Local): Local {
  const d = dossierDe(racine, id);
  fs.mkdirSync(d, { recursive: true });
  const x = Object.assign(lireLocal(racine, id), maj);
  fs.writeFileSync(path.join(d, 'local.json'), JSON.stringify(x, null, 2) + '\n');
  return x;
}

/** Archive téléchargée (une fois) puis extraite dans <id>/cours/ (un cours) ou <id>/contenu/. */
async function telecharger(
  racine: string,
  id: string,
  options: Options = {},
): Promise<{ archive: string; cours: string; dossier: string }> {
  const d = dossierDe(racine, id);
  const archive = path.join(d, 'cours.zip');
  if (!fs.existsSync(archive)) {
    const octets = (await appel(`soumissions/${id}/archive`, Object.assign({}, options, { brut: true }))) as Buffer;
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(archive, octets);
  }
  const estCours = zip.lire(archive).some((e) => e.nom === 'ula-cours.json');
  const cible = path.join(d, estCours ? 'cours' : 'contenu');
  if (!fs.existsSync(path.join(cible, 'ula-soumission.json')) && !fs.existsSync(path.join(cible, 'ula-cours.json'))) {
    fs.rmSync(cible, { recursive: true, force: true });
    zip.extraire(archive, cible);
  }
  return { archive, cours: cible, dossier: cible };
}

/* Liste et détail -------------------------------------------------------------------- */

async function lister(racine: string, etat: unknown, options: Options = {}) {
  const d = (await appel('soumissions' + (etat ? '?etat=' + encodeURIComponent(String(etat)) : ''), options)) as {
    soumissions?: SoumissionRecue[];
  };
  return (d.soumissions || []).map((s) => Object.assign(s, { local: resumeLocal(racine, s.id) }));
}

function resumeLocal(racine: string, id: string) {
  const l = lireLocal(racine, id);
  const f = file.find((x) => x.id === id);
  return {
    telechargee: fs.existsSync(path.join(racine, DOSSIER, id, 'cours.zip')),
    analyse: l.analyse || null,
    decision: l.decision || null,
    enCours: f ? f.etape : null,
  };
}

async function detail(racine: string, id: string, options: Options = {}) {
  const s = (await appel('soumissions/' + verifierId(id), options)) as SoumissionRecue;
  return Object.assign(s, { local: Object.assign(lireLocal(racine, id), resumeLocal(racine, id)) });
}

/* Analyses --------------------------------------------------------------------------- */

const file: EnFile[] = [];
let enMarche = false;

function etatAnalyses() {
  return { file: file.map((x) => ({ id: x.id, fournisseur: x.fournisseur, etape: x.etape })) };
}

/** Met des soumissions dans la file d'analyse (sans doublon). */
function analyser(racine: string, ids: unknown[], fournisseur: string, options: Options = {}) {
  if (!['claude', 'codex', 'gemini'].includes(fournisseur)) throw new Error(tr('IA inconnue.', 'Unknown AI.'));
  let ajoutees = 0;
  for (const id of ids.map(verifierId)) {
    if (file.some((x) => x.id === id)) continue;
    file.push({ id, fournisseur, etape: 'attente' });
    ajoutees++;
  }
  if (!enMarche) {
    enMarche = true;
    void (async () => {
      while (file.length) {
        const x = file[0];
        try {
          await analyserUne(racine, x, options);
        } catch (e) {
          ecrireLocal(racine, x.id, { erreur: { date: new Date().toISOString(), texte: (e as Error).message } });
        }
        file.shift();
      }
      enMarche = false;
    })();
  }
  return Object.assign(etatAnalyses(), { ajoutees });
}

async function verifications(racine: string, cours: string, options: Options): Promise<Verification[]> {
  const resultats: Verification[] = [];
  const c = proposition.controler(cours, {});
  resultats.push({
    id: 'controle',
    etat: c.problemes.length ? 'echec' : c.avertissements.length ? 'avertissement' : 'ok',
    detail: c.problemes.concat(c.avertissements).slice(0, 40),
  });
  const dossiers = ['generated_courses', 'generated_quizzes']
    .map((d) => path.join(cours, d))
    .filter((d) => fs.existsSync(d));
  const executer: typeof import('../../quiz/serveur/lib/executer') =
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- chargé à la demande
    options.executer || require('../../quiz/serveur/lib/executer');
  const python = soumission.pythonDisponible(executer);
  const lancer = async (id: string, commande: string | null, script: string[]) => {
    if (!dossiers.length) return resultats.push({ id, etat: 'ok', detail: [] });
    if (!commande)
      return resultats.push({ id, etat: 'non_faite', detail: [tr('Python introuvable.', 'Python not found.')] });
    const r = await soumission.lancerScript(commande, [path.join(OUTILS, ...script), ...dossiers], racine, {
      ULA_RACINE: racine,
    });
    resultats.push({
      id,
      etat: r.code === 0 ? (soumission.avertissements(r.sortie) ? 'avertissement' : 'ok') : 'echec',
      detail: soumission.lignesUtiles(r.sortie, racine, path.relative(racine, cours).split(path.sep).join('/')),
    });
  };
  await lancer('charte', python, ['charte', 'outils', 'verifier.py']);
  await lancer('quiz', python, ['quiz', 'outils', 'verifier_quiz.py']);
  await lancer('atelier', process.execPath, ['atelier', 'outils', 'verifier.js']);
  return resultats;
}

function consigneRevue(s: SoumissionRecue, verifs: Verification[]): string {
  const m = s.manifeste || {};
  return [
    "Tu relis un cours soumis au catalogue d'Universal Learn Academy par un utilisateur. Le dossier courant",
    "contient le cours extrait de l'archive : ula-cours.json (fiche), ula-soumission.json (manifeste :",
    'informations de génération mesurées et déclarées, vérifications faites chez l’auteur) et les pages de',
    'generated_courses/ et generated_quizzes/. Ne modifie aucun fichier.',
    '',
    'Juge, en lisant les pages : la justesse du contenu (erreurs, approximations), sa clarté et sa progression',
    'pédagogique, sa cohérence avec la fiche (titre, domaine, niveau), le respect de la charte des cours',
    '(README de _outils/charte, _outils/quiz et _outils/atelier), la qualité des quiz et des ateliers, et',
    'l’absence de toute donnée personnelle, de contenu protégé copié ou de contenu inapproprié.',
    '',
    '# Vérifications automatiques refaites sur ce poste',
    ...verifs.map((v) => `- ${v.id} : ${v.etat}${v.detail.length ? ' — ' + v.detail.slice(0, 8).join(' | ') : ''}`),
    '',
    '# Fiche',
    JSON.stringify(m.fiche || s.fiche || {}, null, 2).slice(0, 4000),
    '',
    'Termine OBLIGATOIREMENT ta réponse par un bloc ```json, seul, de la forme :',
    '{"recommandation": "accepter" | "corriger" | "refuser", "resume": "deux ou trois phrases pour',
    'l’auteur, en français", "details": ["point précis (page : problème)", "..."], "note": 0 à 10}',
  ].join('\n');
}

/** Dernier objet JSON de la réponse qui porte une recommandation. */
function lireVerdict(texte: unknown): Verdict | null {
  const blocs = [...String(texte).matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map((m) => m[1]);
  const fin = String(texte).lastIndexOf('{');
  if (fin >= 0) blocs.push(String(texte).slice(fin));
  for (const b of blocs.reverse()) {
    try {
      const v = JSON.parse(b.trim());
      if (v && RECOMMANDATIONS.includes(v.recommandation))
        return {
          recommandation: v.recommandation,
          resume: String(v.resume || '').slice(0, 1500),
          details: (Array.isArray(v.details) ? v.details : [])
            .map((d: unknown) => String(d).slice(0, 400))
            .slice(0, 40),
          note: Number.isFinite(Number(v.note)) ? Math.max(0, Math.min(10, Number(v.note))) : null,
        };
    } catch (e) {
      /* bloc suivant */
    }
  }
  return null;
}

async function analyserUne(racine: string, x: EnFile, options: Options = {}) {
  const id = x.id;
  x.etape = 'telechargement';
  const s = await detail(racine, id, options);
  if ((s.type || 'cours') !== 'cours')
    throw new Error(tr('Seuls les cours s’analysent par l’IA.', 'Only courses are reviewed by the AI.'));
  const { cours } = await telecharger(racine, id, options);
  x.etape = 'verification';
  const verifs = await verifications(racine, cours, options);
  x.etape = 'ia';
  const claude: typeof import('../../quiz/serveur/lib/claude') =
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- chargé à la demande
    options.claude || require('../../quiz/serveur/lib/claude');
  let modele: string | null = null;
  const r = await claude.lancer({
    usage: 'generation',
    fournisseur: x.fournisseur,
    seul: true,
    systeme: null,
    message: consigneRevue(s, verifs),
    autorises: 'Read Grep Glob',
    cwd: cours,
    dossiers: [OUTILS],
    persistance: false,
    delai: 20 * 60 * 1000,
    surEvenement(e: EvenementIa) {
      if (e.type === 'debut') modele = e.modele || null;
    },
  }).promesse;
  const verdict: Verdict = lireVerdict(r.texte) || {
    recommandation: 'corriger',
    resume: tr(
      'L’IA n’a pas rendu de verdict lisible : relire à la main.',
      'The AI gave no readable verdict: review by hand.',
    ),
    details: [String(r.texte || '').slice(-1200)],
    note: null,
  };
  const analyse = Object.assign(verdict, {
    ia: r.fournisseur || x.fournisseur,
    modele: r.modele || modele,
    verifications: verifs,
    date: new Date().toISOString(),
  });
  ecrireLocal(racine, id, { analyse, erreur: null });
  x.etape = 'envoi';
  await appel('soumissions/' + id, {
    methode: 'POST',
    corps: {
      // Une soumission déjà décidée garde son état : seule l'analyse s'ajoute
      ...(['recue', 'analyse'].includes(String(s.etat)) ? { etat: 'analyse' } : {}),
      analyse,
      note: tr(`Analyse terminée : ${verdict.recommandation}.`, `Review finished: ${verdict.recommandation}.`),
    },
    fetch: options.fetch,
  });
  return analyse;
}

/* Décision --------------------------------------------------------------------------- */

/**
 * decision 'accepter' : en mode dépôt (explore/ et app/scripts/ à la racine), le cours
 * entre dans le catalogue ; ailleurs, l'archive reste dans soumissions-recues/ à
 * intégrer plus tard. decision 'refuser' : message obligatoire pour l'auteur.
 */
async function decider(racine: string, id: string, b: Decision = {}, options: Options = {}): Promise<Local> {
  verifierId(id);
  const message = String(b.message || '').trim();
  if (b.decision === 'relier') return relier(racine, id, b, options);
  if (b.decision === 'refuser') {
    if (!message)
      throw new Error(tr('Un message pour l’auteur est nécessaire.', 'A message for the author is needed.'));
    await appel('soumissions/' + id, {
      methode: 'POST',
      corps: { etat: 'refusee', message, note: tr('Soumission refusée.', 'Submission refused.') },
      fetch: options.fetch,
    });
    return ecrireLocal(racine, id, { decision: { decision: 'refuser', message, date: new Date().toISOString() } });
  }
  if (b.decision !== 'accepter') throw new Error(tr('Décision inconnue.', 'Unknown decision.'));
  const sorte = b.type || (await detail(racine, id, options)).type || 'cours';
  if (sorte !== 'cours') return accepterAutre(racine, id, sorte, b, message, options);
  const { archive } = await telecharger(racine, id, options);
  const script = path.join(racine, 'app', 'scripts', 'accepter-proposition.mjs');
  let integration: Record<string, unknown>;
  if (fs.existsSync(script) && fs.existsSync(path.join(racine, 'explore'))) {
    const args = [script, archive];
    for (const [o, v] of <[string, unknown][]>[
      ['--domaine', b.domaine],
      ['--id', b.id],
      ['--pack', b.pack],
    ])
      if (v) args.push(o, String(v));
    if (b.remplacer) args.push('--remplacer');
    const r = spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8', windowsHide: true, timeout: 600000 });
    const sortie = soumission.lignesUtiles((r.stdout || '') + (r.stderr || ''), racine, 'explore');
    if (r.status !== 0)
      throw Object.assign(new Error(tr('Intégration au catalogue refusée.', 'Adding to the catalogue was refused.')), {
        detail: sortie,
      });
    integration = { mode: 'depot', sortie };
  } else integration = { mode: 'archive', archive: path.relative(racine, archive).split(path.sep).join('/') };
  await appel('soumissions/' + id, {
    methode: 'POST',
    corps: {
      etat: 'acceptee',
      ...(message ? { message } : {}),
      note: tr('Soumission acceptée pour le catalogue.', 'Submission accepted for the catalogue.'),
    },
    fetch: options.fetch,
  });
  return ecrireLocal(racine, id, {
    decision: { decision: 'accepter', message, date: new Date().toISOString(), integration },
  });
}

const texte = (v: unknown, n: number) =>
  String(v || '')
    .trim()
    .slice(0, n);

/**
 * Accepter un pack ou un cursus (en mode dépôt : explore/packs/, explore/cursus/), ou des
 * cours de profs (l'administrateur en génère une alternative ; resultat facultatif).
 */
async function accepterAutre(
  racine: string,
  id: string,
  sorte: string,
  b: Decision,
  message: string,
  options: Options,
): Promise<Local> {
  const { dossier } = await telecharger(racine, id, options);
  let integration: Record<string, unknown> | null = null;
  let resultat: { cours: string; titre: string } | undefined;
  if (sorte === 'pack' || sorte === 'cursus') {
    const fichier = path.join(dossier, sorte === 'pack' ? 'ula-pack.json' : 'ula-cursus.json');
    const script = path.join(racine, 'app', 'scripts', 'catalogue.mjs');
    if (fs.existsSync(script) && fs.existsSync(path.join(racine, 'explore'))) {
      const args = [script, 'importer', fichier];
      if (b.id) args.push('--id', String(b.id));
      if (b.remplacer) args.push('--remplacer', 'oui');
      const r = spawnSync(process.execPath, args, {
        cwd: racine,
        encoding: 'utf8',
        windowsHide: true,
        timeout: 120000,
      });
      const sortie = soumission.lignesUtiles((r.stdout || '') + (r.stderr || ''), racine, 'explore');
      if (r.status !== 0)
        throw Object.assign(
          new Error(tr('Intégration au catalogue refusée.', 'Adding to the catalogue was refused.')),
          {
            detail: sortie,
          },
        );
      integration = { mode: 'depot', sortie };
    } else integration = { mode: 'archive', archive: path.relative(racine, fichier).split(path.sep).join('/') };
  } else if (b.cours || b.titre) resultat = { cours: texte(b.cours, 80), titre: texte(b.titre, 160) };
  await appel('soumissions/' + id, {
    methode: 'POST',
    corps: {
      etat: 'acceptee',
      ...(message ? { message } : {}),
      ...(resultat ? { resultat } : {}),
      note:
        sorte === 'sources'
          ? tr(
              'Documents acceptés : un cours va en être généré.',
              'Documents accepted: a course will be generated from them.',
            )
          : tr('Proposition acceptée pour le catalogue.', 'Proposal accepted for the catalogue.'),
    },
    fetch: options.fetch,
  });
  return ecrireLocal(racine, id, {
    decision: {
      decision: 'accepter',
      message,
      date: new Date().toISOString(),
      integration,
      resultat: resultat || null,
    },
  });
}

/** Relie à des cours de profs le cours généré à partir d'eux (visible par l'auteur). */
async function relier(racine: string, id: string, b: Decision, options: Options): Promise<Local> {
  const resultat = { cours: texte(b.cours, 80), titre: texte(b.titre, 160) };
  if (!resultat.titre)
    throw new Error(tr('Indiquer le titre du cours généré.', 'State the title of the generated course.'));
  await appel('soumissions/' + id, {
    methode: 'POST',
    corps: {
      resultat,
      note: tr(`Cours généré : ${resultat.titre}.`, `Generated course: ${resultat.titre}.`),
    },
    fetch: options.fetch,
  });
  const l = lireLocal(racine, id);
  return ecrireLocal(racine, id, { decision: Object.assign({}, l.decision || {}, { resultat }) });
}

async function bloquer(racine: string, id: string, raison: unknown, options: Options = {}): Promise<Local> {
  await appel('bloquer', {
    methode: 'POST',
    corps: { soumission: verifierId(id), raison: String(raison || '').slice(0, 300) },
    fetch: options.fetch,
  });
  return ecrireLocal(racine, id, { bloquee: new Date().toISOString() });
}

export = {
  DOSSIER,
  configure,
  definirJeton,
  lister,
  detail,
  telecharger,
  analyser,
  etatAnalyses,
  decider,
  bloquer,
  dossierDe,
  lireVerdict,
};
