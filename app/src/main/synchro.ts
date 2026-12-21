/* ==========================================================================
   Synchronisation automatique du dossier des données (version 2.5.0)
   --------------------------------------------------------------------------
   Quand le dossier des données est un dépôt Git qui suit une branche d'un dépôt
   distant (le dépôt d'ula de l'auteur du catalogue, ou un dossier des données
   devenu dépôt), l'application propose une fois de le synchroniser
   automatiquement. Activée, la synchro tourne :
     - au lancement (une dizaine de secondes après) ;
     - toutes les 30 minutes, même fenêtre fermée (l'application reste en
       arrière-plan) ;
     - au réveil du PC ;
     - en quittant l'application (10 secondes au plus).
   « Synchroniser maintenant » : bouton nuage de la barre des pages, menu de
   l'icône de la zone de notification, carte Synchronisation des paramètres.

   Le cycle lui-même est dans synchro-git.ts. Ici : le calendrier, l'état montré
   aux pages et aux paramètres, les notifications, et le rechargement de
   l'accueil quand des fichiers arrivent (synchro, ou git pull fait à la main,
   repéré en surveillant le commit de HEAD).

   ULA_SYNCHRO_INTERVALLE_MS (essais) raccourcit l'intervalle de 30 minutes. */

import { app, BrowserWindow, Notification, ipcMain, powerMonitor, screen } from 'electron';
import type { IpcMainInvokeEvent, WebContents } from 'electron';
import os from 'node:os';

import * as chemins from './chemins';
import * as fond from './fond-fenetre';
import * as moteur from './synchro-git';
import type { InfosDepot } from './synchro-git';
import { langue, t, tn } from './i18n';
import type { CleTexte } from './i18n';
import * as integres from './parametres-integres';
import type * as Reglages from './reglages';
import type {
  ChoixProposition,
  DernierCycle,
  InfosProposition,
  ModeSynchro,
  RaisonSynchro,
  StatutSynchro,
} from '../shared/api';

/** Ce que main.ts fournit à demarrer(). */
export interface OptionsSynchro {
  racine: string;
  mode: ModeSynchro;
  reglages: typeof Reglages;
  journal: (texte: string) => void;
  ouvrirParametres: (section: string) => void;
  surStatut?: (statut: StatutSynchro) => void;
}

export const INTERVALLE_MS = Number(process.env.ULA_SYNCHRO_INTERVALLE_MS) || 30 * 60000;
const EXAMEN_MS = Math.min(60000, Math.max(1000, Math.round(INTERVALLE_MS / 10)));
const DELAI_LANCEMENT_MS = 10000;
const DELAI_REVEIL_MS = 30000;
const DELAI_FERMETURE_MS = 10000;
const SURVEILLANCE_MS = 5000;

let o: OptionsSynchro | null = null; // options de demarrer()
let infos: InfosDepot | null = null; // ce que l'on sait du dépôt (moteur.infos)
let dernier: DernierCycle | null = null; // résultat du dernier cycle
let enCours: Promise<DernierCycle> | null = null; // promesse du cycle en cours
let derniere = 0; // date du dernier cycle (automatique ou non)
let teteConnue: string | null = null; // commit de HEAD vu en dernier
let fermetureFaite = false;
let fermetureEnCours = false;
const dejaSignales = new Set();

/** Options fixées par demarrer() : rien ne tourne avant. */
function opts(): OptionsSynchro {
  if (!o) throw new Error('synchro : demarrer() pas encore appelé');
  return o;
}

function reglage(): boolean | null {
  return opts().reglages.lire().synchro.auto;
}
function active(): boolean {
  return Boolean(infos && infos.distant) && reglage() === true;
}

/** État pour les pages, les paramètres et le menu de l'icône. */
export function statut(): StatutSynchro {
  const auto = o ? reglage() : null;
  return {
    visible: Boolean(infos && infos.distant),
    git: infos ? infos.git : null,
    depot: Boolean(infos && infos.depot),
    raison: infos && !infos.distant ? infos.raison || null : null,
    branche: infos ? (infos.branche ?? null) : null,
    distant: infos && infos.distant ? `${infos.distant}/${infos.brancheDistante}` : null,
    adresse: infos ? infos.adresse || null : null,
    mode: o ? o.mode : null,
    auto: auto === true ? true : auto === false ? false : null,
    intervalle: INTERVALLE_MS,
    enCours: Boolean(enCours),
    dernier,
  };
}

function annoncer(): void {
  const s = statut();
  for (const f of BrowserWindow.getAllWindows()) {
    if (f.isDestroyed()) continue;
    if (f.studiesAnnexe) f.webContents.send('synchro:statut', s);
    else pousserVersPage(f.webContents, s);
  }
  // Paramètres ouverts par-dessus une fenêtre des cours (parametres-integres.ts)
  integres.envoyer('synchro:statut', s);
  if (o && o.surStatut) o.surStatut(s);
}

/* L'état va aux pages par executeJavaScript : cours.js (barre du haut) définit
   window.ulaSynchro et y montre le bouton nuage. Sans l'hôte, rien n'est appelé. */
function pousserVersPage(wc: WebContents, s: StatutSynchro = statut()): void {
  if (!s.visible || !wc || wc.isDestroyed()) return;
  const resume = {
    etat: s.enCours ? 'en-cours' : s.dernier ? s.dernier.etat : 'jamais',
    a: s.dernier ? s.dernier.a : null,
    message: s.dernier ? s.dernier.message || '' : '',
    auto: s.auto === true,
  };
  wc.executeJavaScript(`window.ulaSynchro && window.ulaSynchro(${JSON.stringify(resume)})`, false).catch(() => {});
}

/** Accueil rechargé (cursus, liens) quand des fichiers sont arrivés. */
function rechargerAccueil(): void {
  for (const f of BrowserWindow.getAllWindows()) {
    if (f.isDestroyed() || f.studiesAnnexe) continue;
    try {
      const u = new URL(f.webContents.getURL());
      if (/^https?:$/.test(u.protocol) && (u.pathname === '/' || u.pathname === '/index.html')) f.webContents.reload();
    } catch {
      /* page vide ou d'erreur */
    }
  }
}

function notifier(cle: string, titre: string, texte: string): void {
  if (dejaSignales.has(cle) || !Notification.isSupported()) return;
  dejaSignales.add(cle);
  const n = new Notification({ title: titre, body: texte });
  n.on('click', () => opts().ouvrirParametres('synchro'));
  n.show();
}

async function rafraichirInfos(): Promise<InfosDepot> {
  let lues: InfosDepot;
  try {
    lues = await moteur.infos(opts().racine);
  } catch (e) {
    lues = { git: null, depot: false, raison: (e as Error).message };
  }
  infos = lues;
  if (lues.dossierGit) teteConnue = moteur.tete(lues.dossierGit);
  return lues;
}

/**
 * Un cycle (un seul à la fois). raison : « lancement », « periodique », « reveil »,
 * « fermeture », « manuel ».
 */
function synchroniserPour(raison: RaisonSynchro = 'manuel'): Promise<DernierCycle> {
  if (enCours) return enCours;
  enCours = (async (): Promise<DernierCycle> => {
    annoncer();
    const o = opts();
    const lues = !infos || raison === 'manuel' || raison === 'lancement' ? await rafraichirInfos() : infos;
    if (!lues.distant) {
      dernier = {
        etat: 'indisponible',
        message: lues.raison || t('s.pasDistant'),
        a: new Date().toISOString(),
        recus: [],
        conflits: [],
      };
      return dernier;
    }
    derniere = Date.now();
    o.journal(`synchro (${raison})`);
    const r = await moteur.cycle(o.racine, {
      mode: o.mode,
      poste: os.hostname(),
      journal: o.journal,
      delaiReseau: raison === 'fermeture' ? DELAI_FERMETURE_MS : 90000,
    });
    const fait: DernierCycle = { raison, ...r };
    dernier = fait;
    if (lues.dossierGit) teteConnue = moteur.tete(lues.dossierGit);
    if (r.recus.length) rechargerAccueil();
    if (r.conflits.some((c) => c.copie)) {
      const copies = r.conflits.flatMap((c) => (c.copie ? [c.copie] : []));
      notifier(
        `copies:${r.a}`,
        t('s.notif.conflitTitre'),
        tn('s.notif.conflitTexte', copies.length, { liste: copies.map((c) => c.split('/').pop()).join(', ') }),
      );
    }
    if (r.etat === 'connexion' || r.etat === 'manuel' || r.etat === 'erreur') {
      notifier(`${r.etat}:${r.message}`, t('s.notif.impossible'), r.message);
    }
    if (r.avertissement) notifier(`stash:${r.a}`, t('p.synchro.titre'), r.avertissement);
    return fait;
  })()
    .catch((e: unknown): DernierCycle => {
      dernier = {
        etat: 'erreur',
        message: String((e instanceof Error && e.message) || e),
        a: new Date().toISOString(),
        recus: [],
        conflits: [],
      };
      return dernier;
    })
    .finally(() => {
      enCours = null;
      annoncer();
    });
  return enCours;
}

/* Proposition faite une fois, dans une petite fenêtre au style de l'application
   (proposition/), centrée sur la fenêtre des cours (sur l'écran principal si elle
   est cachée) : « Activer », « Plus tard » (redemandé au prochain lancement, comme
   la croix et Échap), « Non merci ». */
const LARGEUR_PROPOSITION = 560;
let proposition: {
  fenetre: BrowserWindow;
  reponse: Promise<ChoixProposition>;
  fermer: (choix: ChoixProposition) => void;
} | null = null;

function bornesProposition(hauteur: number): {
  parent: BrowserWindow | undefined;
  bornes: { x: number; y: number; width: number; height: number };
} {
  const parent = BrowserWindow.getAllWindows().find(
    (w) => !w.isDestroyed() && !w.studiesAnnexe && w.isVisible() && !w.isMinimized(),
  );
  const zone = (parent ? screen.getDisplayMatching(parent.getBounds()) : screen.getPrimaryDisplay()).workArea;
  const ref = parent ? parent.getBounds() : zone;
  const width = Math.min(LARGEUR_PROPOSITION, zone.width),
    height = Math.min(hauteur, zone.height);
  const x = Math.min(Math.max(Math.round(ref.x + (ref.width - width) / 2), zone.x), zone.x + zone.width - width);
  const y = Math.min(Math.max(Math.round(ref.y + (ref.height - height) / 2), zone.y), zone.y + zone.height - height);
  return { parent, bornes: { x, y, width, height } };
}

function proposer(): Promise<boolean> {
  if (proposition) return proposition.reponse.then((c) => c === 'activer');
  let repondre: (choix: ChoixProposition) => void = () => {};
  const reponse = new Promise<ChoixProposition>((r) => {
    repondre = r;
  });
  const { parent, bornes } = bornesProposition(440);
  const f = new BrowserWindow({
    ...bornes,
    parent,
    modal: Boolean(parent),
    show: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    title: t('p.synchro.titre'),
    autoHideMenuBar: true,
    useContentSize: true,
    backgroundColor: fond.couleur(fond.FOND_PANNEAU),
    icon: chemins.ICONE,
    webPreferences: {
      preload: chemins.pont('proposition'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  f.setMenu(null);
  f.studiesAnnexe = true; // pas une fenêtre de cours (fenetres.js)
  fond.declarer(f, fond.FOND_PANNEAU);
  f.webContents.on('will-navigate', (e) => e.preventDefault());
  f.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  let choix: ChoixProposition = 'plus-tard';
  f.on('closed', () => {
    proposition = null;
    repondre(choix);
  });
  proposition = {
    fenetre: f,
    reponse,
    fermer: (c) => {
      choix = c;
      if (!f.isDestroyed()) f.close();
    },
  };
  // Secours : affichée même si la page n'a pas pu donner sa hauteur
  f.once('ready-to-show', () =>
    setTimeout(() => {
      if (!f.isDestroyed() && !f.isVisible()) f.show();
    }, 1500),
  );
  void f.loadFile(chemins.page('proposition'));
  return reponse.then((c) => {
    if (c === 'plus-tard') return false;
    definirAuto(c === 'activer');
    return c === 'activer';
  });
}

const TEXTES_PROPOSITION = [
  'titre',
  'sousTitre',
  'depot',
  'lancement',
  'intervalle',
  'reveil',
  'fermeture',
  'perimetreProgression',
  'perimetreTout',
  'aide',
  'non',
  'plusTard',
  'activer',
] as const;

function brancherProposition(): void {
  const depuisProposition = (e: IpcMainInvokeEvent): boolean =>
    Boolean(proposition && e.sender === proposition.fenetre.webContents);
  ipcMain.handle('proposition:infos', (e): InfosProposition | null =>
    depuisProposition(e) && infos
      ? {
          adresse: infos.adresse,
          distant: `${infos.distant}/${infos.brancheDistante}`,
          branche: infos.brancheDistante,
          mode: opts().mode,
          langue: langue(),
          textes: Object.fromEntries(TEXTES_PROPOSITION.map((k) => [k, t(`s.proposition.${k}` satisfies CleTexte)])),
        }
      : null,
  );
  ipcMain.handle('proposition:repondre', (e, c: unknown) => {
    const choix: ChoixProposition = c === 'activer' || c === 'non' ? c : 'plus-tard';
    if (proposition && depuisProposition(e)) proposition.fermer(choix);
  });
  // Hauteur ajustée au contenu, puis affichée, toujours centrée
  ipcMain.handle('proposition:taille', (e, hauteur: unknown) => {
    if (!proposition || !depuisProposition(e)) return;
    const f = proposition.fenetre;
    const h = Math.max(240, Math.min(900, Math.round(Number(hauteur) * f.webContents.getZoomFactor()) || 440));
    f.setContentSize(LARGEUR_PROPOSITION, h);
    const { bornes } = bornesProposition(f.getBounds().height);
    f.setPosition(bornes.x, bornes.y);
    if (!f.isVisible()) f.show();
  });
}

export function definirAuto(valeur: boolean): StatutSynchro {
  opts().reglages.modifier({ synchro: { auto: Boolean(valeur) } });
  annoncer();
  if (valeur) void synchroniserPour('manuel');
  return statut();
}

/** Calendrier : examen régulier, réveil, surveillance des git pull faits à la main. */
function planifier(): void {
  setInterval(() => {
    if (active() && !enCours && Date.now() - derniere >= INTERVALLE_MS) void synchroniserPour('periodique');
  }, EXAMEN_MS).unref();

  try {
    powerMonitor.on('resume', () => {
      setTimeout(() => {
        if (active()) void synchroniserPour('reveil');
      }, DELAI_REVEIL_MS);
    });
  } catch {
    /* pas de powerMonitor : l'examen régulier suffit */
  }

  // git pull (ou commit) fait à la main pendant que l'application tourne : l'accueil
  // est rechargé pour ne pas montrer un cursus périmé
  setInterval(() => {
    if (enCours || !infos || !infos.dossierGit) return;
    const tete = moteur.tete(infos.dossierGit);
    if (tete && teteConnue && tete !== teteConnue) {
      opts().journal('synchro : HEAD a changé (commande git faite à la main)');
      rechargerAccueil();
      annoncer();
    }
    if (tete) teteConnue = tete;
  }, SURVEILLANCE_MS).unref();

  // En quittant : un dernier cycle, 10 secondes au plus. Les pages ont déjà enregistré
  // leur travail (pagehide) ; principal.js arrête le serveur en parallèle.
  app.on('will-quit', (e) => {
    if (fermetureFaite || !active()) return;
    e.preventDefault();
    if (fermetureEnCours) return;
    fermetureEnCours = true;
    const limite = new Promise((r) => setTimeout(r, DELAI_FERMETURE_MS + 2000));
    void Promise.race([(enCours || Promise.resolve()).then(() => synchroniserPour('fermeture')), limite]).finally(
      () => {
        fermetureFaite = true;
        app.quit();
      },
    );
  });
}

export async function demarrer(options: OptionsSynchro): Promise<void> {
  o = options;
  brancherProposition();
  app.on('web-contents-created', (_e, wc) => {
    wc.on('did-finish-load', () => {
      if (infos && infos.distant) pousserVersPage(wc);
    });
  });
  planifier();
  await new Promise((r) => setTimeout(r, DELAI_LANCEMENT_MS));
  const lues = await rafraichirInfos();
  annoncer();
  if (!lues.distant) return;
  const auto = reglage();
  if (auto === true) void synchroniserPour('lancement');
  else if (auto !== false) await proposer();
}

/** « Synchroniser maintenant ». */
export const synchroniser = (): Promise<DernierCycle> => synchroniserPour('manuel');
