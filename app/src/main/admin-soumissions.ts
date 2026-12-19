/* Jeton d'administration du service de soumission (cloudflare/, ula.romainpiau.dev) :
   seule l'installation de l'administrateur du catalogue en a un. Il est rangé chiffré
   par le système (safeStorage, comme les clés d'API), jamais renvoyé à l'interface, et
   passe au serveur local par l'environnement (ULA_ADMIN_JETON) au démarrage, ou par
   la route admin/jeton quand il change. Les soumissions reçues se gèrent ensuite dans
   l'accueil (section « Soumissions reçues », _outils/ula/lib/admin.js).

   Tant qu'un jeton est enregistré, le service est relevé toutes les 30 min (réglable :
   1 h, 2 h, 6 h, 12 h, 24 h), même application réduite dans la zone de notification ;
   chaque nouvelle soumission « reçue » donne une notification du système. */

import { Notification, safeStorage } from 'electron';

import { t } from './i18n';
import * as reglages from './reglages';
import { chiffrementDisponible } from './claude';
import type { ApiQuiz } from './ia';
import type { ReleveSoumissions, StatutAdmin } from '../shared/api';

const SERVICE = 'https://ula.romainpiau.dev';

function service(): string {
  return (process.env.ULA_SOUMISSIONS_URL || SERVICE).replace(/\/+$/, '');
}

function jeton(): string {
  const enregistre = reglages.lire().admin.jeton;
  if (!enregistre || !enregistre.startsWith('enc:')) return '';
  try {
    return safeStorage.decryptString(Buffer.from(enregistre.slice(4), 'base64'));
  } catch {
    return '';
  }
}

// Vérification automatique des soumissions reçues : toutes les 30 min par défaut
export const INTERVALLES = [30, 60, 120, 360, 720, 1440];
const INTERVALLE_DEFAUT = 30;
let minuterie: NodeJS.Timeout | undefined;
let derniere: ReleveSoumissions | null = null;
let ouvrirSection: () => void = () => {};

function intervalle(): number {
  const m = Number(reglages.lire().admin.intervalle);
  return INTERVALLES.includes(m) ? m : INTERVALLE_DEFAUT;
}

export function statut(): StatutAdmin {
  return {
    configure: Boolean(jeton()),
    service: service(),
    intervalle: intervalle(),
    intervalles: INTERVALLES,
    derniere,
  };
}

/** Relève les soumissions à traiter ; une notification pour celles jamais vues. */
export async function verifier(): Promise<ReleveSoumissions | null> {
  const j = jeton();
  if (!j) return null;
  try {
    const r = await fetch(service() + '/v1/admin/soumissions?etat=recue', {
      headers: { Authorization: 'Bearer ' + j },
      signal: AbortSignal.timeout(20000),
    });
    if (!r.ok) throw new Error(t('p.admin.statut', { statut: r.status }));
    const reponse = (await r.json()) as { soumissions?: { id: string; titre?: string }[] };
    const liste = reponse.soumissions || [];
    const vues = new Set(reglages.lire().admin.vues || []);
    const nouvelles = liste.filter((s) => !vues.has(s.id));
    derniere = { date: new Date().toISOString(), recues: liste.length, nouvelles: nouvelles.length, erreur: null };
    const premiere = nouvelles[0];
    if (premiere) {
      reglages.modifier({ admin: { vues: [...vues, ...nouvelles.map((s) => s.id)].slice(-1000) } });
      if (Notification.isSupported()) {
        const n = new Notification({
          title: t('p.admin.notifTitre'),
          body:
            nouvelles.length === 1
              ? t('p.admin.notifUne', { titre: premiere.titre || premiere.id })
              : t('p.admin.notifPlusieurs', { n: nouvelles.length }),
        });
        n.on('click', () => ouvrirSection());
        n.show();
      }
    }
  } catch (e) {
    derniere = { date: new Date().toISOString(), recues: null, nouvelles: 0, erreur: (e as Error).message };
  }
  return derniere;
}

/** (Re)lance la vérification périodique ; rien sans jeton. */
export function suivre(options: { ouvrir?: () => void; delai?: number } = {}): void {
  if (options.ouvrir) ouvrirSection = options.ouvrir;
  clearInterval(minuterie);
  minuterie = undefined;
  if (!jeton()) return;
  minuterie = setInterval(verifier, intervalle() * 60 * 1000);
  setTimeout(verifier, options.delai == null ? 60 * 1000 : options.delai);
}

export function definirIntervalle(minutes: unknown): StatutAdmin {
  const m = Number(minutes);
  if (!INTERVALLES.includes(m)) throw new Error(t('p.admin.intervalleInconnu'));
  reglages.modifier({ admin: { intervalle: m } });
  suivre({ delai: 0 });
  return statut();
}

/** Enregistre (ou retire, valeur vide) le jeton, après l'avoir essayé auprès du service. */
export async function enregistrer(valeur: unknown, apiQuiz: ApiQuiz): Promise<{ ok: true; supprime?: true }> {
  const texte = String(valeur || '').trim();
  if (!texte) {
    reglages.modifier({ admin: { jeton: '' } });
    delete process.env.ULA_ADMIN_JETON;
    await apiQuiz('PUT', 'ula/admin/jeton', { jeton: '' }).catch(() => {});
    suivre();
    derniere = null;
    return { ok: true, supprime: true };
  }
  if (!chiffrementDisponible()) throw new Error(t('c.sansTrousseau'));
  let r: Response;
  try {
    r = await fetch(service() + '/v1/admin/soumissions?etat=recue', {
      headers: { Authorization: 'Bearer ' + texte },
      signal: AbortSignal.timeout(15000),
    });
  } catch (e) {
    throw new Error(t('p.admin.injoignable'), { cause: e });
  }
  if (r.status === 401) throw new Error(t('p.admin.refuse'));
  if (!r.ok) throw new Error(t('p.admin.statut', { statut: r.status }));
  reglages.modifier({ admin: { jeton: 'enc:' + safeStorage.encryptString(texte).toString('base64') } });
  process.env.ULA_ADMIN_JETON = texte;
  await apiQuiz('PUT', 'ula/admin/jeton', { jeton: texte }).catch(() => {});
  suivre({ delai: 0 });
  return { ok: true };
}

/** À appeler avant de démarrer le serveur local. */
export function appliquer(): void {
  const j = jeton();
  if (j) process.env.ULA_ADMIN_JETON = j;
}
