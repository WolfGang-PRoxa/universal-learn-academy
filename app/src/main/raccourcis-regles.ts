/* Règles des raccourcis (repris de CV Studio), sans dépendance à Electron pour
   pouvoir être vérifiées par les tests (test/raccourcis-regles.test.ts).

   Un emplacement (dossier) est classé dans l'un de ces états :
     missing     aucun raccourci vers l'application ;
     ok          le raccourci de l'application ouvre bien cette installation ;
     other-name  pas de raccourci au nom de l'application, mais un autre l'ouvre ;
     outdated    il ouvre une autre copie de l'application (ancien emplacement) ;
     broken      il ouvre un fichier qui n'existe plus ;
     foreign     il ouvre un autre programme, ou n'est pas un raccourci lisible.

   Sous Windows, les chemins se comparent sans tenir compte de la casse ; sous
   Linux, à l'identique. */

import path from 'node:path';

import type { EtatRaccourci } from '../shared/api';

export const NOM = 'Universal Learn Academy';

export type Plateforme = NodeJS.Platform;

/** Raccourci lu sur le disque (ou erreur de lecture). */
export interface Lien {
  target?: string;
  args?: string;
  error?: string;
}

export type { EtatRaccourci };
export type ActionRaccourci = 'create' | 'repair' | 'replace' | 'none';

export function fichierRaccourci(plateforme: Plateforme = process.platform): string {
  return plateforme === 'win32' ? NOM + '.lnk' : 'universal-learn-academy.desktop';
}

/** Chemin comparable : séparateurs unifiés, sans guillemets (et sans casse sous Windows). */
export function normaliserChemin(valeur: unknown, plateforme: Plateforme = process.platform): string {
  const texte = String(valeur || '')
    .trim()
    .replace(/^"(.*)"$/, '$1');
  if (!texte) return '';
  if (plateforme === 'win32')
    return path.win32
      .normalize(texte)
      .replace(/[\\]+$/, '')
      .toLowerCase();
  return path.posix.normalize(texte).replace(/\/+$/, '');
}

/** Arguments comparables : guillemets et espaces superflus retirés, chemins normalisés. */
export function normaliserArguments(valeur: unknown, plateforme: Plateforme = process.platform): string {
  return String(valeur || '')
    .trim()
    .split(/\s+(?=(?:[^"]*"[^"]*")*[^"]*$)/)
    .filter(Boolean)
    .map((a) => normaliserChemin(a, plateforme))
    .join(' ');
}

/** Le raccourci lance-t-il exactement cette installation (même exécutable, mêmes arguments) ? */
export function lanceApp(
  lien: Lien | null | undefined,
  attendu: Lien,
  plateforme: Plateforme = process.platform,
): boolean {
  if (
    !lien ||
    !lien.target ||
    normaliserChemin(lien.target, plateforme) !== normaliserChemin(attendu.target, plateforme)
  )
    return false;
  return normaliserArguments(lien.args, plateforme) === normaliserArguments(attendu.args, plateforme);
}

/** Le raccourci vise-t-il une copie de l'application (même nom d'exécutable) ailleurs ? */
export function ressembleApp(
  lien: Lien | null | undefined,
  attendu: Lien,
  plateforme: Plateforme = process.platform,
): boolean {
  if (!lien || !lien.target) return false;
  const p = plateforme === 'win32' ? path.win32 : path.posix;
  const nom = (c: unknown): string =>
    p.basename(normaliserChemin(c, plateforme)).replace(/-\d+(\.\d+)*(-[\w.]+)?(?=\.appimage$)/i, '');
  return nom(lien.target) === nom(attendu.target);
}

/** Ce qu'on a trouvé dans un emplacement. */
export interface Trouve {
  /** Raccourci au nom de l'application (null s'il n'existe pas). */
  primary: Lien | null;
  /** Sa cible existe-t-elle ? */
  primaryTargetExists?: boolean;
  /** Autres raccourcis du dossier qui lancent l'application. */
  others?: string[];
}

/** État d'un emplacement. */
export function classer(
  { primary, primaryTargetExists = true, others = [] }: Trouve,
  attendu: Lien,
  plateforme: Plateforme = process.platform,
): EtatRaccourci {
  if (!primary) return others.length ? 'other-name' : 'missing';
  if (primary.error || !primary.target) return 'foreign';
  if (lanceApp(primary, attendu, plateforme)) return 'ok';
  if (!primaryTargetExists) return 'broken';
  if (ressembleApp(primary, attendu, plateforme)) return 'outdated';
  return 'foreign';
}

/**
 * Action à mener pour obtenir un raccourci valide.
 *   create   aucun fichier : création ;
 *   repair   le raccourci est à nous mais périmé : il est remplacé ;
 *   replace  le fichier ouvre autre chose : remplacement après confirmation ;
 *   none     un raccourci valide existe déjà, rien à faire.
 */
export function actionPrevue(etat: EtatRaccourci): ActionRaccourci {
  switch (etat) {
    case 'missing':
      return 'create';
    case 'outdated':
    case 'broken':
      return 'repair';
    case 'foreign':
      return 'replace';
    default:
      return 'none';
  }
}

/** Le raccourci trouvé peut-il être mis à la corbeille par l'application ? */
export function supprimable(etat: EtatRaccourci): boolean {
  return ['ok', 'other-name', 'outdated', 'broken'].includes(etat);
}

/* -- Fichiers .desktop (Linux) ------------------------------------------- */

/** Découpe la ligne Exec d'un .desktop en { target, args }. */
export function lireDesktop(texte: string): Lien {
  const entree = /^\[Desktop Entry\]/m.test(texte);
  const exec = (texte.match(/^Exec=(.*)$/m) || [])[1];
  if (!entree || !exec) return { error: 'pas un raccourci .desktop lisible' };
  const morceaux = exec.trim().match(/"(?:[^"\\]|\\.)*"|\S+/g) || [];
  const target = (morceaux.shift() || '').replace(/^"(.*)"$/, '$1').replace(/\\(.)/g, '$1');
  const args = morceaux.filter((m) => !/^%[fFuUick]$/.test(m)).join(' ');
  return { target, args };
}

function guillemets(valeur: string): string {
  return /[\s"\\$`]/.test(valeur) ? '"' + valeur.replace(/(["\\$`])/g, '\\$1') + '"' : valeur;
}

export function ecrireDesktop({
  target,
  args,
  icon,
  description,
}: {
  target: string;
  args?: string;
  icon: string;
  description: string;
}): string {
  return [
    '[Desktop Entry]',
    'Type=Application',
    'Name=' + NOM,
    'Comment=' + description,
    'Exec=' + [guillemets(target), args].filter(Boolean).join(' ') + ' %U',
    'Icon=' + icon,
    'Terminal=false',
    'Categories=Education;',
    'StartupWMClass=' + NOM,
    '',
  ].join('\n');
}
