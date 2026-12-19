/* ==========================================================================
   Langue de l'application (version 2.6.0)
   --------------------------------------------------------------------------
   Les textes de l'hôte (paramètres, paramétrage guidé, documentation, menus,
   notifications, fenêtres annexes) sont rangés par clé dans un dictionnaire par
   langue : src/shared/i18n/fr.ts (la référence) et en.ts. TypeScript vérifie que les
   deux dictionnaires ont les mêmes clés, et test/i18n.test.ts les mêmes variables.

   La langue choisie est le réglage « langue » de parametres.json (null tant que
   l'utilisateur ne l'a pas choisie : la fenêtre de choix s'ouvre alors au
   lancement, langue du système présélectionnée).

   Les pages servies par le serveur local (accueil, barre du haut) lisent la
   langue dans l'agent utilisateur (« ULA-langue/en ») ; le programme des outils
   (_outils/app) la demande à l'hôte (global.studiesHote.langue()).

   Ajouter une langue : un fichier <code>.ts sur le modèle d'en.ts, une entrée
   dans LANGUES, et les dictionnaires des pages (_outils/app/textes.js,
   _outils/ula/assets/textes.js, _outils/charte/assets/cours.js) et la
   documentation (resources/doc/<code>/). Voir la documentation technique.
   ========================================================================== */

import { app } from 'electron';

import type { Langue } from '../shared/api';
import { en } from '../shared/i18n/en';
import { fr, type ClePluriel, type CleTexte } from '../shared/i18n/fr';
import type * as Reglages from './reglages';

export type { ClePluriel, CleTexte };
export type Variables = Record<string, string | number | null | undefined>;

export const LANGUES: { code: Langue; nom: string; locale: string }[] = [
  { code: 'fr', nom: 'Français', locale: 'fr-FR' },
  { code: 'en', nom: 'English', locale: 'en-GB' },
];
export const DICTIONNAIRES: Record<Langue, Record<CleTexte, string>> = { fr, en };

let reglages: typeof Reglages | null = null;
const auditeurs = new Set<(code: Langue) => void>();

function valide(code: unknown): Langue | null {
  return LANGUES.some((l) => l.code === code) ? (code as Langue) : null;
}

/** Langue du système : français s'il parle français, anglais sinon. */
export function detecter(): Langue {
  let l = '';
  try {
    l = String(app.getLocale() || app.getSystemLocale() || '');
  } catch {
    /* avant ready */
  }
  return /^fr\b/i.test(l) ? 'fr' : 'en';
}

export function brancher(r: typeof Reglages): void {
  reglages = r;
}

/** Langue choisie par l'utilisateur, ou null s'il ne l'a pas encore choisie. */
export function choisie(): Langue | null {
  return reglages ? valide(reglages.lire().langue) : null;
}

/** Langue en usage : celle choisie, sinon celle du système. */
export function langue(): Langue {
  return choisie() || detecter();
}

export function locale(code: Langue = langue()): string {
  return (LANGUES.find((l) => l.code === code) || LANGUES[0]).locale;
}

export function definir(code: string): Langue {
  const c = valide(code);
  if (!c) throw new Error('Langue inconnue : ' + code);
  const avant = langue();
  reglages?.modifier({ langue: c });
  if (c !== avant)
    for (const fn of auditeurs) {
      try {
        fn(c);
      } catch {
        /* fenêtre fermée */
      }
    }
  return c;
}

export function surChangement(fn: (code: Langue) => void): void {
  if (typeof fn === 'function') auditeurs.add(fn);
}

export function remplir(texte: string, vars?: Variables): string {
  if (!vars) return texte;
  return texte.replace(/\{(\w+)\}/g, (m, k: string) =>
    vars[k] === undefined || vars[k] === null ? m : String(vars[k]),
  );
}

/** Texte de la clé dans la langue en usage (ou celle demandée), variables {nom} remplacées. */
export function t(cle: CleTexte, vars?: Variables, code: Langue = langue()): string {
  const d = DICTIONNAIRES[code] || DICTIONNAIRES.fr;
  const texte: string | undefined = d[cle] !== undefined ? d[cle] : DICTIONNAIRES.fr[cle];
  return remplir(texte === undefined ? cle : texte, vars);
}

/** Singulier (« .un ») ou pluriel (« .plusieurs ») selon n ; 0 est singulier en français. */
export function tn(cle: ClePluriel, n: number, vars?: Variables, code: Langue = langue()): string {
  const un = n === 1 || (code === 'fr' && n === 0);
  return t(`${cle}.${un ? 'un' : 'plusieurs'}` as CleTexte, Object.assign({ n }, vars), code);
}

/** Dictionnaire complet d'une langue (français pour les clés manquantes), pour les pages de l'hôte. */
export function dictionnaire(code: Langue = langue()): Record<CleTexte, string> {
  return Object.assign({}, DICTIONNAIRES.fr, DICTIONNAIRES[code] || {});
}
