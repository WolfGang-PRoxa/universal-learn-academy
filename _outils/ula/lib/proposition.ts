/* « Proposer ce cours » (studies/_outils/ula)
   --------------------------------------------------------------------------
   Prépare l'archive d'un cours de l'espace d'un utilisateur pour le catalogue :
   seulement les pages générées (generated_courses/, generated_quizzes/) et la
   fiche du cours, sans les sources des enseignants (PDF, diapositives, sujets),
   sans le travail ni les données personnelles. Le contrôle est bloquant, comme
   celui des builds (mêmes règles, regles.js), avec en plus :
   - des types de fichiers limités aux pages, styles, scripts, données et images ;
   - aucun chemin local (C:\Users\…, /home/…) ni le nom du profil dans les pages.
   L'archive est écrite dans <racine>/propositions/ ; une issue préremplie du dépôt
   public sert à l'envoyer (l'utilisateur y joint l'archive). Côté catalogue,
   app/scripts/accepter-proposition.mjs la relit avec les mêmes contrôles. */

import fs = require('fs');
import path = require('path');
import langue = require('../../quiz/serveur/lib/langue');
import espace = require('./espace');
import regles = require('./regles');
import zip = require('./zip');
import catalogue = require('./catalogue');
import type { FicheCours } from './types';

const { tr } = langue;
const { DEPOT } = catalogue;

const PERMIS = /\.(html?|css|js|mjs|json|svg|png|jpe?g|gif|webp|txt|md)$/i;
const TEXTE = /\.(html?|css|js|mjs|json|svg|txt|md)$/i;
const DOSSIERS = ['generated_courses', 'generated_quizzes'];
/** Champs saisis qui complètent ula-cours.json. */
interface Infos {
  titre?: unknown;
  domaine?: unknown;
  niveau?: unknown;
  origine?: unknown;
  description?: unknown;
}

const DOMAINES = ['informatique', 'mathematiques', 'langues', 'communication', 'sciences', 'lettres', 'autres'];

function parcourir(dossier: string, base = dossier, liste: string[] = []): string[] {
  let entrees: fs.Dirent[];
  try {
    entrees = fs.readdirSync(dossier, { withFileTypes: true });
  } catch (e) {
    return liste;
  }
  for (const e of entrees) {
    const f = path.join(dossier, e.name);
    if (e.isDirectory()) parcourir(f, base, liste);
    else liste.push(path.relative(base, f).split(path.sep).join('/'));
  }
  return liste;
}

function slugId(t: unknown): string {
  return (
    String(t)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'cours'
  );
}

/**
 * Contrôle un dossier de cours et renvoie { fichiers, problemes, avertissements }.
 * `interdits` : textes qui ne doivent apparaître dans aucune page (nom du profil…).
 */
function controler(
  dossier: string,
  { interdits = [] }: { interdits?: string[] } = {},
): { fichiers: { nom: string; fichier: string }[]; problemes: string[]; avertissements: string[] } {
  const fichiers: { nom: string; fichier: string }[] = [];
  const problemes: string[] = [];
  const avertissements: string[] = [];
  const motifsLocaux = [/[A-Za-z]:\\Users\\[^\\\s"'<]+/, /\/home\/[a-z_][\w.-]*\//i, /\/Users\/[^/\s"'<]+\//];
  for (const d of DOSSIERS) {
    for (const r of parcourir(path.join(dossier, d))) {
      const c = `${d}/${r}`;
      const regle = regles.exclusion(c, { racine: false });
      if (regle) {
        problemes.push(`${c} : ${regle.raison}`);
        continue;
      }
      if (!PERMIS.test(c)) {
        problemes.push(
          tr(
            `${c} : type de fichier non accepté (pages, styles, scripts, données et images seulement : pas de sources d'enseignants)`,
            `${c}: file type not accepted (pages, styles, scripts, data and images only: no teachers' sources)`,
          ),
        );
        continue;
      }
      const abs = path.join(dossier, ...c.split('/'));
      if (TEXTE.test(c)) {
        const t = fs.readFileSync(abs, 'utf8');
        for (const m of motifsLocaux) {
          const x = m.exec(t);
          if (x) problemes.push(tr(`${c} : chemin local « ${x[0]} »`, `${c}: local path “${x[0]}”`));
        }
        for (const mot of interdits.filter(Boolean))
          if (new RegExp(`(^|[^\\p{L}\\d])${mot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}\\d]|$)`, 'iu').test(t))
            problemes.push(tr(`${c} : contient « ${mot} »`, `${c}: contains “${mot}”`));
        if (/\.html?$/i.test(c)) {
          for (const m of t.matchAll(/(?:href|src)="(\.\.\/(?!\.\.\/\.\.\/\.\.\/_outils)[^"#?]*)"/g)) {
            const cible = path.posix.normalize(path.posix.join(path.posix.dirname(c), m[1]));
            if (!cible.startsWith('..') && !DOSSIERS.some((x) => cible.startsWith(x + '/')))
              avertissements.push(
                tr(
                  `${c} : lien vers ${cible}, qui ne sera pas dans l'archive`,
                  `${c}: link to ${cible}, which will not be in the archive`,
                ),
              );
          }
        }
      }
      fichiers.push({ nom: c, fichier: abs });
    }
  }
  if (!fichiers.some((f) => /\.html?$/i.test(f.nom)))
    problemes.push(
      tr(
        'Aucune page dans generated_courses/ ni generated_quizzes/ : rien à proposer.',
        'No page in generated_courses/ or generated_quizzes/: nothing to propose.',
      ),
    );
  return { fichiers, problemes, avertissements };
}

/**
 * Dossier et fiche (ula-cours.json) d'un cours de l'espace du profil, prêts pour une
 * proposition ou une soumission : { dossier, fiche, interdits }.
 */
function fiche(
  racine: string,
  nomProfil: string,
  cheminCours: unknown,
  infos: Infos = {},
): { dossier: string; fiche: FicheCours & { format: string; id: string; domaine: string }; interdits: string[] } {
  const p = espace.profil(racine, nomProfil);
  if (!p) throw new Error(tr('Aucun profil choisi.', 'No profile selected.'));
  const dossier = path.resolve(racine, String(cheminCours));
  if (!dossier.startsWith(p.dossier + path.sep))
    throw new Error(
      tr(
        'Seul un cours de l’espace du profil peut être proposé.',
        'Only a course from the profile’s space can be proposed.',
      ),
    );
  if (fs.existsSync(path.join(dossier, espace.FICHE_LIEN)))
    throw new Error(tr('Ce cours vient déjà du catalogue.', 'This course already comes from the catalogue.'));
  const ancienne: Partial<FicheCours> = espace.lireJson(path.join(dossier, espace.FICHE_COURS)) || {};
  const titre = String(infos.titre || ancienne.titre || path.basename(dossier))
    .trim()
    .slice(0, 120);
  const domaine = DOMAINES.includes(infos.domaine as string)
    ? (infos.domaine as string)
    : DOMAINES.includes(ancienne.domaine as string)
      ? (ancienne.domaine as string)
      : 'autres';
  const f = {
    format: 'ula-cours-1',
    id: /^[a-z0-9][a-z0-9-]{0,80}$/.test(ancienne.id || '') ? (ancienne.id as string) : slugId(titre),
    titre,
    domaine,
    niveau: String(infos.niveau || ancienne.niveau || '').slice(0, 80),
    origine: String(infos.origine || ancienne.origine || '').slice(0, 120),
    teinte: ancienne.teinte || '',
    description: String(infos.description || ancienne.description || '').slice(0, 600),
  };
  return { dossier, fiche: f, interdits: [nomProfil, espace.nomSession()] };
}

/**
 * Prépare la proposition d'un cours de l'espace du profil.
 * @param infos  { titre, domaine, niveau, origine, description } (complètent ula-cours.json)
 */
function preparer(
  racine: string,
  nomProfil: string,
  cheminCours: unknown,
  infos: Infos = {},
): { archive: string; nom: string; url: string; fichiers: number; avertissements: string[] } {
  const { dossier, fiche: f, interdits } = fiche(racine, nomProfil, cheminCours, infos);
  const { fichiers, problemes, avertissements } = controler(dossier, { interdits });
  if (problemes.length) {
    const e: Error & { problemes?: string[] } = new Error(
      tr(
        'Proposition refusée : ' + problemes.length + ' problème(s).',
        'Proposal refused: ' + problemes.length + ' problem(s).',
      ),
    );
    e.problemes = problemes;
    throw e;
  }
  const date = new Date().toISOString().slice(0, 10);
  const nom = `${f.id}-${date}.zip`;
  const archive = path.join(racine, 'propositions', nom);
  zip.ecrire(archive, [
    { nom: espace.FICHE_COURS, donnees: Buffer.from(JSON.stringify(f, null, 2) + '\n') },
    ...fichiers,
  ]);
  const corps = [
    "Proposition d'un cours pour le catalogue d'Universal Learn Academy.",
    '',
    `- Titre : ${f.titre}`,
    `- Domaine : ${f.domaine}`,
    f.niveau ? `- Niveau : ${f.niveau}` : null,
    f.origine ? `- Origine : ${f.origine}` : null,
    `- Pages : ${fichiers.filter((f) => /\.html?$/i.test(f.nom)).length} (${fichiers.length} fichiers)`,
    '',
    f.description,
    '',
    `**Archive à joindre** : faire glisser \`${nom}\` (dossier \`propositions\` de ULA) dans ce message.`,
    '',
    "L'archive ne contient que les pages générées : ni sources d'enseignants, ni travail personnel (contrôle fait par l'application).",
  ]
    .filter((l) => l !== null)
    .join('\n');
  const url =
    `https://github.com/${DEPOT.proprietaire}/${DEPOT.nom}/issues/new?` +
    new URLSearchParams({ title: `Proposition de cours : ${f.titre}`, body: corps }).toString();
  return { archive, nom, url, fichiers: fichiers.length, avertissements };
}

export = { controler, fiche, preparer, DOMAINES, PERMIS, slugId };
