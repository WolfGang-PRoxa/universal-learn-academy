/* Extension de l'atelier pour le serveur local (_outils/quiz/serveur) : routes
   /api/atelier/… (chargée par _outils/quiz/serveur/lib/extensions.ts).

     GET  travail?page=/explore/informatique/bases-de-donnees-3/generated_courses/td-01-x.html
                                  travail enregistré pour la page
     POST travail { page, id, etat }
                                  enregistre l'état d'un atelier de la page
     POST aide { page, message, contexte, session, reprendre, majContexte }
                                  conversation avec Claude (flux d'événements)
     POST corriger { page, editeur, contexte, cibles }
                                  correction structurée : note, commentaire, remarques

   Le travail d'une page est gardé dans un seul fichier, dans l'espace du profil
   actif (jamais dans explore/) :
     <profil>/<cursus>/<cours>/td_results/<nom de la page>.json
   (ou, pour une page hors du catalogue et hors d'un dossier generated_courses,
   dans td_results/ à côté de la page). Format décrit dans _outils/atelier/README.md. */

import fs = require('fs');
import path = require('path');
import crypto = require('crypto');
import langue = require('../../quiz/serveur/lib/langue');
import type { IncomingMessage, ServerResponse } from 'http';
import type { Corps, Extension, OutilsServeur, Relais } from '../../quiz/serveur/types';
const { tr } = langue;

type Chemins = OutilsServeur['chemins'];
/** Fichier de travail d'une page (td_results/<page>.json, format décrit dans le README). */
interface FichierTravail {
  format: string;
  ateliers: Record<string, EtatTravail>;
  page?: string;
  titre?: string;
  maj?: string;
}
// Ce qu'envoie la page (claude.js de l'atelier, contexte()), tel quel : rien n'y est garanti
type QuestionRecue = Partial<ContexteQuestionAtelier>;
interface ContexteRecu {
  quiz?: Partial<ContexteAtelier['quiz']>;
  question?: QuestionRecue;
}

const PROMPTS = path.join(__dirname, 'prompts');
const MOTIF_ID = /^[A-Za-z0-9_-]{1,80}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Consignes à Claude (en français) ; quand l'application est en anglais, il répond en anglais
function prompt(nom: string) {
  return (
    fs.readFileSync(path.join(PROMPTS, nom + '.md'), 'utf8').trim() +
    tr(
      '',
      '\n\nThe student uses the application in English: write your whole answer in English (the texts of the JSON included), even though the exercise is in French.',
    )
  );
}
function ligne(etiquette: string, valeur: unknown) {
  return valeur === undefined || valeur === null || valeur === '' ? '' : etiquette + ' : ' + valeur + '\n';
}

/* Fichiers de travail ------------------------------------------------------- */

function fichierTravail(chemins: Chemins, page: unknown, creer?: boolean) {
  const abs = chemins.depuisUrl(page);
  if (!abs || path.extname(abs) !== '.html' || !fs.existsSync(abs))
    throw new Error(tr('Page invalide : ' + page, 'Invalid page: ' + page));
  const t = chemins.espace.travailDePage(chemins.RACINE, abs, { creer });
  if (!t.dossier) {
    if (creer) throw new Error(tr(t.raison || 'Aucun profil choisi.', t.raison || 'No profile selected.'));
    return { abs, fichier: null };
  }
  return { abs, fichier: path.join(t.dossier, 'td_results', path.basename(abs, '.html') + '.json') };
}

function lireTravail(f: string): FichierTravail | null {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8')) as FichierTravail;
  } catch (e) {
    return null;
  }
}

function titrePage(abs: string) {
  try {
    const s = fs.readFileSync(abs, 'utf8');
    const h1 = s.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    return h1
      ? h1[1]
          .replace(/<[^>]+>/g, '')
          .replace(/\s+/g, ' ')
          .trim()
      : path.basename(abs);
  } catch (e) {
    return path.basename(abs);
  }
}

function enregistrer(chemins: Chemins, b: Corps) {
  if (!b || !MOTIF_ID.test(String(b.id || '')))
    throw new Error(tr("Identifiant d'atelier invalide.", 'Invalid workshop identifier.'));
  if (!b.etat || typeof b.etat !== 'object') throw new Error(tr('État manquant.', 'Missing state.'));
  const { abs, fichier } = fichierTravail(chemins, b.page, true);
  const t: FichierTravail = lireTravail(fichier!) || { format: 'studies-atelier/travail-1', ateliers: {} };
  t.page = chemins.relatif(abs);
  t.titre = titrePage(abs);
  t.ateliers[b.id as string] = b.etat as EtatTravail;
  t.maj = new Date().toISOString();
  fs.mkdirSync(path.dirname(fichier!), { recursive: true });
  const tmp = fichier + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(t, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, fichier!);
  return chemins.relatif(fichier!);
}

/* Messages pour Claude ----------------------------------------------------------- */

function texteQuestion(q: QuestionRecue) {
  if (!q) return '';
  let t = '## Exercice' + (q.theme ? ' : ' + q.theme : '') + '\n';
  t += ligne('Atelier', q.numero) + ligne('Type de travail', q.type);
  t += '\nÉnoncé :\n' + (q.enonce || '(non fourni)') + '\n';
  if (q.details) t += '\n' + q.details + '\n';
  t += "\nTravail actuel de l'étudiant :\n```\n" + (q.reponse || '(vide)') + '\n```\n';
  t += ligne("Solution déjà affichée par l'étudiant", q.corrigee ? 'oui' : 'non');
  if (q.solution)
    t +=
      '\nSolution proposée' +
      (q.corrigee ? '' : ' (ne pas la révéler sauf demande explicite)') +
      ' :\n```\n' +
      q.solution +
      '\n```\n';
  if (q.explication) t += ligne('Explication de la solution', '\n' + q.explication);
  return t;
}

function messageAide(b: Corps) {
  const c = (b.contexte || {}) as ContexteRecu;
  let m = '';
  if (!b.reprendre) {
    m +=
      '# Contexte\n' +
      ligne('Page', b.page) +
      ligne('TD', c.quiz && c.quiz.titre) +
      ligne('Matière', c.quiz && [c.quiz.matiere, c.quiz.niveau].filter(Boolean).join(', '));
    if (c.question) m += '\n' + texteQuestion(c.question);
    m += "\n# Demande de l'étudiant\n";
  } else if (c.question && b.majContexte) {
    m += '(Travail mis à jour)\n' + texteQuestion(c.question) + "\n# Demande de l'étudiant\n";
  }
  return m + String(b.message || '').slice(0, 8000);
}

const SCHEMA_CORRECTION = {
  type: 'object',
  properties: {
    note: { type: 'number', enum: [0, 0.25, 0.5, 0.75, 1] },
    commentaire: { type: 'string' },
    remarques: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          cible: { type: 'string' },
          niveau: { type: 'string', enum: ['erreur', 'attention', 'info'] },
          message: { type: 'string' },
        },
        required: ['niveau', 'message'],
      },
    },
  },
  required: ['note', 'commentaire', 'remarques'],
};

/* Routes ------------------------------------------------------------------------- */

async function api(route: string, req: IncomingMessage, res: ServerResponse, o: OutilsServeur): Promise<unknown> {
  const url = new URL(req.url!, 'http://127.0.0.1');
  const m = req.method;

  if (route === 'travail' && m === 'GET') {
    const { fichier } = fichierTravail(o.chemins, url.searchParams.get('page'));
    const t = fichier ? lireTravail(fichier) : null;
    return o.envoyerJson(res, 200, {
      ateliers: (t && t.ateliers) || {},
      fichier: fichier ? o.chemins.relatif(fichier) : null,
    });
  }

  if (route === 'travail' && m === 'POST') {
    return o.envoyerJson(res, 200, { fichier: enregistrer(o.chemins, await o.lireCorps(req)) });
  }

  if (route === 'aide' && m === 'POST') {
    const b = await o.lireCorps(req);
    const session = UUID.test((b.session as string) || '') ? (b.session as string) : crypto.randomUUID();
    const reprendre = Boolean(b.reprendre && UUID.test((b.session as string) || ''));
    // eslint-disable-next-line prefer-const -- le rappel peut le lire avant qu'il soit affecté
    let relais: Relais | undefined;
    const appel = o.claude.lancer({
      usage: 'aide',
      systeme: prompt('aide'),
      message: messageAide(Object.assign({}, b, { reprendre })),
      session,
      reprendre,
      outils: 'Read,Grep,Glob',
      dossiers: [o.chemins.RACINE, o.chemins.OUTILS],
      cwd: o.chemins.dossierLocal('conversations'),
      delai: 4 * 60 * 1000,
      surEvenement: (e) => relais && relais.surEvenement(e),
    });
    relais = o.relayer(res, session, appel);
    return relais!.fin();
  }

  if (route === 'corriger' && m === 'POST') {
    const b = await o.lireCorps(req);
    const q = ((b.contexte || {}) as ContexteRecu).question || {};
    let message = texteQuestion(Object.assign({}, q, { corrigee: true }));
    if (Array.isArray(b.cibles) && b.cibles.length) {
      message +=
        '\nNoms exacts des éléments du travail (à reprendre tels quels dans « cible ») :\n' +
        b.cibles
          .slice(0, 200)
          .map((c: unknown) => '- ' + c)
          .join('\n') +
        '\n';
    }
    message += '\nCorrige ce travail.';
    const r = await o.claude.lancer({
      usage: 'correction',
      systeme: prompt('correction'),
      message,
      persistance: false,
      outils: '',
      schema: SCHEMA_CORRECTION,
      cwd: o.chemins.dossierLocal('conversations'),
      delai: 4 * 60 * 1000,
      surEvenement: (e) => {
        if (e.type === 'quota' && o.quota) o.quota(e.info);
      },
    }).promesse;
    let s = r.structure as { note?: number; commentaire?: string; remarques?: unknown[] } | null;
    if (!s) {
      try {
        s = JSON.parse(r.texte);
      } catch (e) {
        throw new Error(tr('Réponse de correction illisible.', 'Unreadable marking answer.'), { cause: e });
      }
    }
    return o.envoyerJson(res, 200, {
      note: s!.note,
      commentaire: s!.commentaire,
      remarques: s!.remarques || [],
      modele: r.modele,
    });
  }

  return false;
}

// Pour le portail : les TD d'un cours et l'état du travail enregistré (dans le
// dossier du cours de l'espace du profil, `travail`)
function travauxMatiere(dossierMatiere: string, relatif: (abs: string) => string, travail: string | null) {
  const res: {
    page: string;
    titre: string;
    ateliers: number;
    commences: number;
    corriges: number;
    maj: string | null | undefined;
  }[] = [];
  const cours = path.join(dossierMatiere, 'generated_courses');
  let pages;
  try {
    pages = fs.readdirSync(cours).filter((n) => /^(td|tp)-.*\.html$/.test(n));
  } catch (e) {
    return res;
  }
  for (const n of pages.sort()) {
    const abs = path.join(cours, n);
    let source;
    try {
      source = fs.readFileSync(abs, 'utf8');
    } catch (e) {
      continue;
    }
    const total = (source.match(/<div class="atelier"/g) || []).length;
    if (!total) continue;
    const t = travail ? lireTravail(path.join(travail, 'td_results', n.replace(/\.html$/, '.json'))) : null;
    const ateliers = t ? Object.values(t.ateliers || {}) : [];
    res.push({
      page: relatif(abs),
      titre: titrePage(abs),
      ateliers: total,
      commences: ateliers.filter((a) => a.resume !== 'vide').length,
      corriges: ateliers.filter((a) => a.correction).length,
      maj: t ? t.maj : null,
    });
  }
  return res;
}

const extension: Extension = { nom: 'atelier', api, travauxMatiere };
export = extension;
