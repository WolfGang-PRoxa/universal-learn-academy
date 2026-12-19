// Textes traduits des fenêtres de l'hôte (src/shared/i18n), chargés une fois par page depuis le
// processus principal (window.studies.i18n).

import type { Langue, TextesLangue } from '../../shared/api';

type Variables = Record<string, string | number | null | undefined>;

let textes: Record<string, string> = {};
let langueCourante: Langue = 'fr';
let localeCourante = 'fr-FR';

/** Charge le dictionnaire de la langue en usage. */
export async function chargerTextes(): Promise<TextesLangue> {
  const d = await window.studies.i18n.textes();
  textes = d.textes || {};
  langueCourante = d.langue || 'fr';
  localeCourante = d.locale || 'fr-FR';
  document.documentElement.lang = langueCourante;
  return d;
}

/** Texte de la clé, variables {nom} remplacées. */
export function t(cle: string, vars?: Variables): string {
  const texte = textes[cle] !== undefined ? textes[cle] : cle;
  if (!vars) return texte;
  return texte.replace(/\{(\w+)\}/g, (m, k: string) => {
    const v = vars[k];
    return v === undefined || v === null ? m : String(v);
  });
}

/** Singulier ou pluriel selon n (0 est singulier en français). */
export function tn(cle: string, n: number, vars?: Variables): string {
  const un = n === 1 || (langueCourante === 'fr' && n === 0);
  return t(`${cle}.${un ? 'un' : 'plusieurs'}`, { n, ...vars });
}

export const langue = (): Langue => langueCourante;
export const locale = (): string => localeCourante;

/** Message d'une erreur du processus principal, sans le préfixe d'Electron. */
export function messageErreur(e: unknown): string {
  const brut = e instanceof Error ? e.message : e;
  return String(brut || t('commun.erreurInconnue')).replace(
    /^Error invoking remote method '[^']+':\s*(Error:\s*)?/,
    '',
  );
}

/** Appelle fn après `delai` ms sans nouvel appel. */
export function antiRebond<A extends unknown[]>(fn: (...args: A) => void, delai: number): (...args: A) => void {
  let minuterie: ReturnType<typeof setTimeout> | undefined;
  return (...args: A) => {
    clearTimeout(minuterie);
    minuterie = setTimeout(() => fn(...args), delai);
  };
}
