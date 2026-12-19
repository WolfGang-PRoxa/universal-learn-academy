/* Mises à jour automatiques à partir des releases GitHub (electron-updater),
   sur le modèle de CV Studio. Au lancement (si le paramètre est activé), la
   nouvelle version est téléchargée en arrière-plan puis installée à la fermeture,
   ou tout de suite sur demande.

   Dépôt privé : GitHub ne montre ses releases qu'avec un jeton. Aucun jeton n'est
   jamais placé dans l'exécutable. Si la lecture publique échoue (404), on essaie
   le jeton de GitHub CLI déjà connectée sur ce poste (`gh auth token`) : il reste
   en mémoire le temps de la recherche et du téléchargement. Pour les autres
   utilisateurs, la mise à jour ne fonctionnera qu'une fois le dépôt public. */

import { app, powerMonitor } from 'electron';
import { execFile } from 'node:child_process';
import { autoUpdater } from 'electron-updater';

import { t } from './i18n';
import { DEPOT } from './depot';
import type { ReglagesMaj, StatutMaj } from '../shared/api';

/** Statut sans sa date ni le mode de lecture, ajoutés par emettre(). */
type NouveauStatut = Omit<StatutMaj, 'a' | 'viaGh'>;

let envoyer: (statut: StatutMaj) => void = () => {};
// Réglages « updates » (reglages.ts), lus à chaque recherche : ils changent sans redémarrer
let options: () => Partial<ReglagesMaj> | null | undefined = () => ({});
let dernier: StatutMaj = { etat: 'repos' };
let configure = false;
let viaGh = false;

function messageCourt(erreur: unknown): string {
  const texte = String((erreur instanceof Error && erreur.message) || erreur || 'erreur inconnue');
  if (/\b404\b/.test(texte)) return t('u.aucuneVersion');
  if (/\b401\b|\b403\b/.test(texte)) return t('u.refus');
  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|net::ERR_/i.test(texte)) return t('u.connexion');
  const ligne = (texte.split('\n')[0] ?? '').trim();
  return ligne.length > 160 ? ligne.slice(0, 157) + '…' : ligne;
}

const messageBrut = (e: unknown): string => String(e instanceof Error ? e.message : e);

function emettre(statut: NouveauStatut): void {
  dernier = { ...statut, a: new Date().toISOString(), viaGh };
  envoyer(dernier);
}

// Téléchargement et installation à la fermeture selon les réglages du moment
function appliquerOptions(): void {
  const o = options() || {};
  autoUpdater.autoDownload = o.autoDownload !== false;
  autoUpdater.autoInstallOnAppQuit = o.installOnQuit !== false;
}

function configurer(): void {
  appliquerOptions();
  if (configure) return;
  configure = true;
  autoUpdater.logger = null;
  autoUpdater.on('checking-for-update', () => emettre({ etat: 'recherche' }));
  autoUpdater.on('update-available', (info) => emettre({ etat: 'disponible', version: info.version }));
  autoUpdater.on('update-not-available', () => emettre({ etat: 'a-jour' }));
  autoUpdater.on('download-progress', (p) => emettre({ etat: 'telechargement', pourcent: Math.round(p.percent) }));
  autoUpdater.on('update-downloaded', (info) => emettre({ etat: 'pret', version: info.version }));
  autoUpdater.on('error', (e) => emettre({ etat: 'erreur', message: messageCourt(e) }));
}

/** Jeton de GitHub CLI connectée sur ce poste, ou null. Sans bloquer le processus
    principal : il achemine aussi la molette et le clavier vers les fenêtres. */
function jetonGh(): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      execFile(
        'gh',
        ['auth', 'token', '--hostname', 'github.com'],
        { encoding: 'utf8', timeout: 10000, windowsHide: true },
        (err, stdout) => {
          const jeton = String(stdout || '').trim();
          resolve(!err && /^[\w-]{20,}$/.test(jeton) ? jeton : null);
        },
      );
    } catch {
      resolve(null);
    }
  });
}

export function init(
  rappel: (statut: StatutMaj) => void,
  lireOptions?: () => Partial<ReglagesMaj> | null | undefined,
): void {
  envoyer = rappel;
  if (lireOptions) options = lireOptions;
}
export function statut(): StatutMaj {
  return dernier;
}

let verificationEnCours: Promise<StatutMaj> | null = null;

// Une seule recherche à la fois (démarrage, recherche périodique, paramètres, icône)
export function verifier(): Promise<StatutMaj> {
  if (!verificationEnCours)
    verificationEnCours = verifierUneFois().finally(() => {
      verificationEnCours = null;
    });
  return verificationEnCours;
}

async function verifierUneFois(): Promise<StatutMaj> {
  if (process.env.ULA_MAJ_ESSAI === '1') {
    // Essais de la recherche périodique hors application installée
    emettre({ etat: 'a-jour', essai: true });
    return dernier;
  }
  if (!app.isPackaged) {
    emettre({ etat: 'indisponible', message: t('u.seulementInstallee') });
    return dernier;
  }
  if (process.platform === 'linux' && !process.env.APPIMAGE) {
    emettre({ etat: 'indisponible', message: t('u.appImage') });
    return dernier;
  }
  configurer();
  try {
    await autoUpdater.checkForUpdates();
  } catch (e) {
    // Dépôt privé : nouvel essai avec le jeton de GitHub CLI, s'il y en a un
    const jeton = !viaGh && /\b404\b/.test(messageBrut(e)) ? await jetonGh() : null;
    if (!jeton) {
      emettre({ etat: 'erreur', message: messageCourt(e) });
      return dernier;
    }
    viaGh = true;
    autoUpdater.setFeedURL({
      provider: 'github',
      owner: DEPOT.proprietaire,
      repo: DEPOT.nom,
      private: true,
      token: jeton,
    });
    try {
      await autoUpdater.checkForUpdates();
    } catch (e2) {
      emettre({ etat: 'erreur', message: messageCourt(e2) });
    }
  }
  return dernier;
}

/* -- Recherche périodique ------------------------------------------------------
   Comme Modding Manager : fermer la fenêtre laisse l'application en arrière-plan,
   elle ne se relancerait donc plus et ne verrait jamais de nouvelle version. À la
   fréquence choisie dans les paramètres (30 min à 24 h, 1 h par défaut ; examen toutes
   les 5 minutes), au réveil du PC et peu après que la
   fenêtre se cache, elle relit les releases si le réglage « mises à jour
   automatiques » est actif. La version trouvée se télécharge en arrière-plan (ou sur
   demande, si le téléchargement automatique est désactivé) et
   s'installe en quittant l'application (Quitter dans le menu de l'icône) ou par
   « Redémarrer et installer » ; une notification le dit, une seule fois par version.
   ULA_MAJ_INTERVALLE_MS (essais) raccourcit l'intervalle et l'examen. */

// Fréquences proposées (minutes), 1 heure par défaut (2.14.1)
export const INTERVALLES_MIN = [30, 60, 180, 360, 720, 1440];
export const INTERVALLE_DEFAUT_MIN = 60;
const INTERVALLE_ESSAI_MS = Number(process.env.ULA_MAJ_INTERVALLE_MS) || 0;

export function intervalleValide(minutes: unknown): number {
  const n = Number(minutes);
  return INTERVALLES_MIN.includes(n) ? n : INTERVALLE_DEFAUT_MIN;
}
/** Intervalle choisi dans les paramètres, en ms. */
function intervalleMs(): number {
  return INTERVALLE_ESSAI_MS || intervalleValide((options() || {}).intervalMinutes) * 60000;
}
// Examen régulier : assez fréquent pour le plus court intervalle proposé (30 min)
const EXAMEN_MS = INTERVALLE_ESSAI_MS ? Math.max(1000, Math.round(INTERVALLE_ESSAI_MS / 4)) : 5 * 60000;
const BIENTOT_MS = Math.min(60000, EXAMEN_MS);

let periodique: { bientot: () => void } | null = null;

/** Ce qu'un examen décide : rien, ou relire les releases. */
export function etapeSuivante({
  derniere,
  maintenant,
  pret,
  intervalle = intervalleMs(),
}: {
  derniere: number;
  maintenant: number;
  pret: boolean;
  intervalle?: number;
}): 'attendre' | 'verifier' {
  if (pret) return 'attendre'; // déjà téléchargée : elle s'installe en quittant
  return maintenant - derniere >= intervalle ? 'verifier' : 'attendre';
}

export function demarrerPeriodique({
  actif,
  journal = () => {},
}: {
  actif: () => boolean;
  journal?: (ligne: string) => void;
}): { bientot: () => void } {
  if (periodique) return periodique;
  // Le lancement vient de vérifier (ou va le faire, quelques secondes après)
  let derniere = Date.now();
  let encours = false;
  let minuterie: NodeJS.Timeout | null = null;
  async function examiner(): Promise<void> {
    if (encours) return;
    encours = true;
    try {
      if (!actif()) return;
      if (etapeSuivante({ derniere, maintenant: Date.now(), pret: dernier.etat === 'pret' }) !== 'verifier') return;
      derniere = Date.now();
      journal('recherche périodique de mise à jour');
      await verifier();
    } catch (e) {
      journal('recherche périodique impossible : ' + messageCourt(e));
    } finally {
      encours = false;
    }
  }
  setInterval(() => {
    void examiner();
  }, EXAMEN_MS).unref();
  // PC réveillé : il a pu dormir toute la nuit, la relecture est due
  const p = {
    bientot(): void {
      if (minuterie) clearTimeout(minuterie);
      minuterie = setTimeout(() => {
        minuterie = null;
        void examiner();
      }, BIENTOT_MS);
    },
  };
  periodique = p;
  try {
    powerMonitor.on('resume', () => {
      derniere = 0;
      p.bientot();
    });
  } catch {
    /* pas de powerMonitor : l'examen régulier suffit */
  }
  return p;
}

export function bientot(): void {
  if (periodique) periodique.bientot();
}

/** Téléchargement automatique désactivé : la version trouvée se télécharge sur demande. */
export function telecharger(): boolean {
  if (dernier.etat !== 'disponible') return false;
  autoUpdater.downloadUpdate().catch((e) => emettre({ etat: 'erreur', message: messageCourt(e) }));
  return true;
}

export function installerMaintenant(): boolean {
  if (dernier.etat !== 'pret') return false;
  setImmediate(() => autoUpdater.quitAndInstall(false, true));
  return true;
}
