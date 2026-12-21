/* ==========================================================================
   Universal Learn Academy, application installée (app/) : processus principal
   --------------------------------------------------------------------------
   L'application installée est un « hôte » autour du programme des outils
   (_outils/app/principal.js : fenêtres, menu, serveur local), le même que
   lance lancer-app.bat. L'hôte ajoute ce qu'une application distribuée doit
   avoir : paramètres, mises à jour automatiques, fenêtre au lancement,
   raccourcis, connexion à Claude, dossier des données, profils.

   Au démarrage :
   1. il lit les paramètres, déplace le dossier des données s'il le faut
      (ancien Documents/ULA, ou « Déplacer… » demandé dans les paramètres :
      deplacement.ts), puis choisit le dossier des données et celui des
      outils (donnees.ts) ; les outils livrés sont copiés ou mis à jour dans le
      dossier local ; les cours, eux, se téléchargent depuis l'accueil ;
   2. il installe PGlite (questions SQL) dans le dossier local de l'outil s'il
      manque, à partir de la copie livrée : pas besoin de Node sur le poste ;
   3. il applique les clés d'API enregistrées (Anthropic : claude.ts ; OpenAI et
      Gemini : ia.ts) ;
   4. il publie global.studiesHote et ULA_RACINE, puis charge le programme des outils ;
   5. il recherche une mise à jour si le paramètre est activé ;
   6. si le dossier des données est un dépôt Git suivi, il le synchronise
      (synchro.ts : au lancement, toutes les 30 minutes, au réveil, en quittant).

   Avant tout cela, tant que la langue n'est pas choisie, la fenêtre de choix
   de la langue s'ouvre (choix-langue.ts) : c'est le premier écran après
   l'installation. Textes de l'hôte : src/i18n (français et anglais).
   ========================================================================== */

import { app, BrowserWindow, Notification, dialog, ipcMain, nativeTheme, session, shell, webContents } from 'electron';
import type { WebContents } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

import * as chemins from './chemins';
import * as reglages from './reglages';
import * as lancement from './fenetre-lancement';
import * as majs from './mises-a-jour';
import * as raccourcis from './raccourcis';
import * as claude from './claude';
import * as ia from './ia';
import * as adminSoumissions from './admin-soumissions';
import * as donnees from './donnees';
import type { Dossiers } from './donnees';
import * as deplacement from './deplacement';
import type { ResultatDeplacement } from './deplacement';
import * as diagnostic from './diagnostic';
import * as arrierePlan from './arriere-plan';
import * as synchro from './synchro';
import * as i18n from './i18n';
import * as choixLangue from './choix-langue';
import * as integres from './parametres-integres';
import * as doc from './documentation';
import { ID_APP, URL_RELEASES } from './depot';
import * as logger from './logger';
import type { ErrorOptions } from './logger';
import * as smoothScroll from './smooth-scroll';
import * as fond from './fond-fenetre';
import * as whatsNew from './whats-new';
import type {
  CursusExemple,
  DossierOuvrable,
  EtatProfils,
  EtatQuiz,
  IaConnectees,
  IpcArgs,
  IpcChannel,
  IpcResult,
  Langue,
  DerniereRecherche,
  EtatMaj,
  Rectangle,
  ReglagesQuiz,
  ResultatCreationProfil,
  StatutMaj,
  Theme,
} from '../shared/api';

const docIntegree = integres.documentation;
const guideIntegre = integres.guide;

const NOM = 'Universal Learn Academy';

/** Charge un module du programme des outils (_outils/app), dont le chemin n'est connu qu'à
 *  l'exécution : `require` de Node, gardé tel quel par la construction (sortie CommonJS). */
function chargerOutil(fichier: string): unknown {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require(fichier);
}

// Dossier de paramètres alternatif (essais automatiques)
const essai = process.env.ULA_USER_DATA || process.env.STUDIES_USER_DATA;
if (essai) app.setPath('userData', essai);
else migrerParametres();

// Journal (2.14.0) : <userData>\logs\universal-learn-academy.log, et capture des erreurs
// non prévues (processus principal, fenêtres, processus enfants), voir logger.ts
logger.init();
logger.capture();

// Jusqu'à la version 1.0.3, l'application s'appelait Studies : ses paramètres étaient
// dans %APPDATA%\Studies (~/.config/Studies). Ils sont repris une fois.
function migrerParametres() {
  try {
    const nouveau = app.getPath('userData');
    const ancien = path.join(app.getPath('appData'), 'Studies');
    if (fs.existsSync(path.join(nouveau, 'parametres.json')) || !fs.existsSync(path.join(ancien, 'parametres.json')))
      return;
    fs.mkdirSync(nouveau, { recursive: true });
    for (const f of ['parametres.json', 'fenetre.json']) {
      if (fs.existsSync(path.join(ancien, f))) fs.copyFileSync(path.join(ancien, f), path.join(nouveau, f));
    }
  } catch (e) {
    /* paramètres par défaut */
  }
}

// Calcul des fenêtres masquées de Windows (Chromium) désactivé, comme le fait VS Code :
// quand il se trompe, ou tarde à voir que la fenêtre est de nouveau visible, la page
// se croit cachée, ne se dessine plus et ne défile plus jusqu'au prochain clic. C'est
// le gel de la molette observé jusqu'à la 2.3.0 (voir diagnostic.ts).
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

// Lancé depuis un terminal de VS Code : Electron se prendrait pour Node dans le serveur
delete process.env.ELECTRON_RUN_AS_NODE;

app.setAppUserModelId(ID_APP);

// Tant que le programme n'est pas chargé (préparation des outils, dialogues), fermer
// une fenêtre ne doit pas quitter l'application ; principal.js gère ensuite la fin.
app.on('window-all-closed', () => {});

i18n.brancher(reglages);
const { t } = i18n;

/* -- Échelle de l'interface ------------------------------------------------------- */

// Réglage « affichage.echelle » : 0 (Automatique, 100 %) ou 50 à 200 par pas de 10.
// Le programme des outils (fenetres.js) l'applique à toutes les fenêtres et s'abonne
// aux changements faits dans les paramètres.
const auditeursEchelle = new Set<(facteur: number) => void>();
function echelleValide(v: unknown): number {
  const n = Math.round(Number(v) / 10) * 10;
  return Number.isFinite(n) && n >= 50 && n <= 200 ? n : 0;
}
// Réglage « affichage.infobulle » (2.11.0) : délai d'apparition des infobulles, en ms,
// de 0 à 2500 par pas de 100. Les pages le lisent dans l'agent utilisateur
// (« ULA-infobulle/<ms> », cours.js) ; à chaque changement, window.ulaInfobulles(ms).
function infobulleValide(v: unknown): number {
  const n = Math.round(Number(v) / 100) * 100;
  return Number.isFinite(n) ? Math.min(2500, Math.max(0, n)) : 0;
}
function delaiInfobulle(): number {
  return infobulleValide(reglages.lire().affichage.infobulle);
}
function annoncerInfobulle(): void {
  const ms = delaiInfobulle();
  if (agentDeBase) session.defaultSession.setUserAgent(agentUtilisateur());
  for (const f of BrowserWindow.getAllWindows()) {
    if (f.isDestroyed() || f.studiesAnnexe) continue;
    if (agentDeBase) f.webContents.setUserAgent(agentUtilisateur());
    f.webContents.executeJavaScript(`window.ulaInfobulles && window.ulaInfobulles(${ms})`, false).catch(() => {});
  }
}
// Réglage « affichage.theme » (2.14.0) : « system » (selon Windows, par défaut), « light »
// ou « dark ». nativeTheme.themeSource l'applique à toutes les fenêtres : leurs pages
// suivent prefers-color-scheme, et leur fond aussi (fond-fenetre.ts, 2.17.0). Le bouton de
// thème de la barre des cours (cours.js) ouvre un menu des trois choix (2.17.0) ; il change
// le réglage par un message de console « __ula_theme__:dark » ; chaque page reçoit ensuite
// window.ulaTheme('dark'), qui retire le thème qu'elle avait forcé pour son animation et
// coche le choix dans son menu. Le choix figure aussi dans l'agent utilisateur
// (« ULA-theme/system »), pour les pages ouvertes ensuite.
const THEMES: readonly Theme[] = ['system', 'light', 'dark'];
const MARQUE_THEME = '__ula_theme__:';
function themeValide(v: unknown): Theme {
  return THEMES.includes(v as Theme) ? (v as Theme) : 'system';
}
function themeChoisi(): Theme {
  return themeValide(reglages.lire().affichage.theme);
}
function appliquerTheme(): void {
  nativeTheme.themeSource = themeChoisi();
}
function annoncerTheme(): void {
  appliquerTheme();
  const theme = themeChoisi();
  if (agentDeBase) session.defaultSession.setUserAgent(agentUtilisateur());
  for (const f of BrowserWindow.getAllWindows()) {
    if (f.isDestroyed()) continue;
    if (agentDeBase) f.webContents.setUserAgent(agentUtilisateur());
    f.webContents
      .executeJavaScript(`window.ulaTheme && window.ulaTheme(${JSON.stringify(theme)})`, false)
      .catch(() => {});
  }
}
function changerTheme(theme: string): void {
  reglages.modifier({ affichage: { theme: themeValide(theme) } });
  annoncerTheme();
}
app.on('web-contents-created', (_e, contenu) => {
  contenu.on('console-message', (ev: { message?: unknown }, ...anciens: unknown[]) => {
    const message = ev && ev.message !== undefined ? ev.message : anciens[1];
    if (typeof message === 'string' && message.startsWith(MARQUE_THEME))
      changerTheme(message.slice(MARQUE_THEME.length).trim());
  });
});
appliquerTheme();
// Le fond des fenêtres suit lui aussi le thème affiché, sans relancer (fond-fenetre.ts)
fond.suivre();

// Réglage « affichage.scroll » (2.14.1) : défilement désactivé, par défaut ou fluide, dans
// toutes les pages de l'application, vues intégrées comprises (smooth-scroll.ts)
const defilement = smoothScroll.create(() => reglages.lire().affichage.scroll);
defilement.install(app);
function annoncerDefilement(): void {
  defilement.announce(webContents.getAllWebContents());
}

function facteurEchelle(): number {
  return (echelleValide(reglages.lire().affichage.echelle) || 100) / 100;
}
function annoncerEchelle(): void {
  const e = facteurEchelle();
  for (const fn of auditeursEchelle) {
    try {
      fn(e);
    } catch {
      /* fenêtre fermée entre-temps */
    }
  }
  integres.zoomer(e);
  docIntegree.zoomer(e);
  guideIntegre.zoomer(e);
}

let racine: string | null = null;
let outils: string | null = null;
let modeDonnees: donnees.ModeDonnees | null = null;

/* -- Fenêtre de préparation des outils (première ouverture, nouvelle version) -- */

function fenetrePreparation(
  titre = t('m.preparation.titre'),
  texte = t('m.preparation.texte'),
  indetermine = false,
): BrowserWindow {
  const sombre = nativeTheme.shouldUseDarkColors;
  const f = new BrowserWindow({
    width: 460,
    height: 170,
    resizable: false,
    minimizable: false,
    maximizable: false,
    frame: false,
    show: false,
    backgroundColor: fond.couleur(fond.FOND_PAGE, sombre),
    icon: chemins.ICONE,
    webPreferences: { sandbox: true, contextIsolation: true },
  });
  const html = `<!doctype html><meta charset="utf-8"><style>
    body{margin:0;padding:28px 32px;font:15px system-ui,"Segoe UI",sans-serif;color:${sombre ? '#e8e6e1' : '#1f1d1a'};background:${sombre ? '#131417' : '#fafaf8'}}
    h1{font-size:17px;margin:0 0 6px}p{margin:0 0 16px;opacity:.75}
    .barre{height:8px;border-radius:4px;background:${sombre ? '#2a2c31' : '#e6e3dc'};overflow:hidden}
    .barre i{display:block;height:100%;width:0;background:#3d6fb6;transition:width .2s}
    .barre.indetermine i{width:30%;animation:va 1.4s ease-in-out infinite alternate}
    @keyframes va{from{margin-left:0}to{margin-left:70%}}</style>
    <h1>${echapper(titre)}</h1><p id="t">${echapper(texte)}</p>
    <div class="barre${indetermine ? ' indetermine' : ''}"><i id="b"></i></div>`;
  void f.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  f.once('ready-to-show', () => f.show());
  return f;
}

const ENTITES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
function echapper(texte: unknown): string {
  return String(texte).replace(/[&<>"]/g, (c) => ENTITES[c] ?? c);
}

function attendre(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function synchroniserOutils(cible: string): Promise<donnees.ResultatSynchroOutils> {
  const f = fenetrePreparation();
  await attendre(150);
  let resultat;
  try {
    resultat = donnees.synchroniser(donnees.outilsLivres(), cible, (fait, total) => {
      const p = Math.round((fait / total) * 100);
      if (!f.isDestroyed())
        f.webContents
          .executeJavaScript(
            `b.style.width="${p}%";t.textContent=${JSON.stringify(t('m.preparation.fichiers', { fait, total }))}`,
          )
          .catch(() => {});
    });
  } finally {
    if (!f.isDestroyed()) f.destroy();
  }
  if (resultat.conserves.length) {
    fs.writeFileSync(
      path.join(cible, '.ula-conserves.txt'),
      'Fichiers modifiés dans ce dossier, gardés tels quels lors de la mise à jour des outils / Files modified in this folder, kept as they are when the tools were updated:\n' +
        resultat.conserves.join('\n') +
        '\n',
    );
  }
  return resultat;
}

/* -- Déplacement du dossier des données au démarrage -------------------------------- */

// Avant le serveur local : rien n'est ouvert dans le dossier pendant la copie
async function deplacerAvecFenetre(source: string, cible: string): Promise<ResultatDeplacement> {
  const f = fenetrePreparation(t('m.deplacement.titre'), t('m.deplacement.texte', { cible }), true);
  await attendre(150);
  try {
    return await deplacement.deplacer(source, cible);
  } finally {
    if (!f.isDestroyed()) f.destroy();
  }
}

function signalerDeplacement(r: ResultatDeplacement, source: string, cible: string): void {
  if (r.ok && r.ancienRestant)
    dialog.showMessageBoxSync({
      type: 'warning',
      title: NOM,
      message: t('m.deplacement.ancienRestant', { dossier: r.ancienRestant }),
      detail: r.message,
    });
  else if (!r.ok)
    logger.showErrorSync({
      title: NOM,
      scope: 'data',
      message: t('m.deplacement.echec', { source, cible }),
      detail: t(`m.deplacement.raison.${r.raison}`, { cible }),
      error: r.message ? new Error(r.message) : null,
    });
}

async function preparerDossier(): Promise<void> {
  const r = reglages.lire();
  // « Déplacer… » demandé dans les paramètres
  const demande = r.donnees.deplacement;
  if (demande) {
    reglages.modifier({ donnees: { deplacement: '' } });
    const source = donnees.racineChoisie(r);
    const res = await deplacerAvecFenetre(source, demande);
    if (res.ok) {
      const dossier = path.resolve(demande) === path.resolve(donnees.dossierParDefaut()) ? '' : demande;
      reglages.modifier({ donnees: { dossier }, cours: { mode: 'integre', dossier: '' } });
    }
    signalerDeplacement(res, source, demande);
    return;
  }
  // Version 2.8.0 : l'ancien dossier par défaut Documents/ULA quitte Documents
  const ancien = donnees.ancienDossierParDefaut();
  const nouveau = donnees.dossierParDefaut();
  const action = deplacement.migrationAFaire(r, ancien, nouveau);
  if (action === 'noter') reglages.modifier({ donnees: { dossier: ancien } });
  else if (action === 'deplacer') signalerDeplacement(await deplacerAvecFenetre(ancien, nouveau), ancien, nouveau);
}

/* -- Choix du dossier des données au démarrage ------------------------------------ */

async function dossierDesDonnees(): Promise<Extract<Dossiers, { racine: string }> | null> {
  for (;;) {
    const r = donnees.resoudre(reglages.lire());
    if (r.racine !== null) {
      if (r.aSynchroniser) {
        try {
          await synchroniserOutils(donnees.dossierOutilsLocal());
        } catch (e) {
          const err = e as Error & { code?: string; dossier?: string };
          const introuvables = err.code === 'OUTILS_INTROUVABLES';
          logger.showErrorSync({
            title: NOM,
            scope: 'tools',
            message: t('m.erreur.preparation'),
            detail: introuvables ? t('m.erreur.outilsIntrouvables') : t('m.erreur.preparationAide'),
            error: introuvables ? new Error(`tools not found: ${err.dossier}`) : err,
          });
          return null;
        }
      }
      return r;
    }
    const choix = dialog.showMessageBoxSync({
      type: 'warning',
      title: NOM,
      message: r.introuvable ? t('m.donnees.introuvable', { dossier: r.introuvable }) : r.erreur,
      detail: t('m.donnees.detail', { dossier: donnees.dossierParDefaut() }),
      buttons: [t('m.donnees.choisir'), t('m.donnees.defaut'), t('m.donnees.quitter')],
      defaultId: 0,
      cancelId: 2,
    });
    if (choix === 2) return null;
    if (choix === 1) {
      reglages.modifier({ donnees: { dossier: '' }, cours: { mode: 'integre', dossier: '' } });
      continue;
    }
    const d = dialog.showOpenDialogSync({
      title: t('m.donnees.titre'),
      properties: ['openDirectory', 'createDirectory'],
    });
    if (d && d[0]) reglages.modifier({ donnees: { dossier: d[0] }, cours: { mode: 'integre', dossier: '' } });
  }
}

/* -- PGlite (questions SQL) -------------------------------------------------------- */

// Le serveur cherche PGlite dans son dossier local (_outils/quiz/serveur/lib/chemins.js)
function dossierLocalQuiz(): string {
  return path.join(
    process.env.LOCALAPPDATA || process.env.XDG_CACHE_HOME || path.join(app.getPath('home'), '.cache'),
    'studies-quiz',
  );
}

function installerPglite(): void {
  const local = dossierLocalQuiz();
  const cible = path.join(local, 'node_modules', '@electric-sql', 'pglite');
  if (fs.existsSync(path.join(cible, 'package.json'))) return;
  const source = path.join(
    app.getAppPath() + (app.isPackaged ? '.unpacked' : ''),
    'node_modules',
    '@electric-sql',
    'pglite',
  );
  if (!fs.existsSync(source)) return;
  try {
    fs.mkdirSync(path.dirname(cible), { recursive: true });
    fs.cpSync(source, cible, { recursive: true });
    const pkg = path.join(local, 'package.json');
    if (!fs.existsSync(pkg))
      fs.writeFileSync(pkg, JSON.stringify({ name: 'studies-quiz-dependances', private: true }, null, 2));
  } catch {
    /* le serveur essaiera npm, comme sans l'application */
  }
}

/* -- Anciens raccourcis « Studies » ---------------------------------------------------- */

// Jusqu'à la version 1.0.3, les raccourcis s'appelaient « Studies ». Ceux du Bureau
// et du menu Démarrer qui ouvrent cette installation (ou une installation disparue)
// sont retirés : les nouveaux portent le nom de l'application.
function nettoyerAnciensRaccourcis(): void {
  if (process.platform !== 'win32' || !app.isPackaged) return;
  const dossiers = [
    app.getPath('desktop'),
    path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs'),
  ];
  const ici = path.dirname(process.execPath).toLowerCase();
  for (const d of dossiers) {
    const f = path.join(d, 'Studies.lnk');
    if (!fs.existsSync(f)) continue;
    try {
      const cible = String(shell.readShortcutLink(f).target || '');
      if (path.dirname(cible).toLowerCase() === ici || (/studies\.exe$/i.test(cible) && !fs.existsSync(cible)))
        fs.rmSync(f, { force: true });
    } catch {
      /* raccourci illisible : laissé */
    }
  }
}

/* -- Paramètres ------------------------------------------------------------------- */

// Depuis la version 2.6.2, les paramètres s'ouvrent dans la fenêtre des cours, par-dessus
// la page (voile et panneau centré, comme Modding Manager) : parametres-integres.ts.
// La fenêtre des cours est d'abord montrée si elle était cachée (zone de notification).
integres.configurer({ zoom: () => facteurEchelle() });

function ouvrirParametres(section?: string): void {
  if (!integres.ouvrir(section)) {
    montrerFenetre();
    integres.ouvrir(section);
  }
}

/** Fenêtre d'un appel : celle de la page, ou celle qui porte les paramètres (la doc, le guide). */
function fenetreDe(emetteur: WebContents): BrowserWindow | null {
  return integres.fenetreDeLaVue(emetteur) || BrowserWindow.fromWebContents(emetteur);
}

/* -- Documentation et paramétrage guidé (2.6.0) ------------------------------------- */

// Documentation (doc/) : depuis la version 2.7.0, posée par-dessus la page dans la
// fenêtre des cours, comme les paramètres (parametres-integres.ts) ; déjà ouverte, elle
// passe devant et va à la page demandée.
function ouvrirDocumentation(page?: string): void {
  if (!docIntegree.ouvrir(page)) {
    montrerFenetre();
    docIntegree.ouvrir(page);
  }
}

// Paramétrage guidé (guide/) : une étape à la fois. Depuis la version 2.14.2, posé
// par-dessus la page dans la fenêtre des cours, comme la documentation et les paramètres,
// dans un panneau de taille moyenne ; ouvert depuis la documentation, il passe devant
// elle. Les réglages s'appliquent au fil des étapes, par les mêmes canaux que les
// paramètres.
function ouvrirGuide(): void {
  if (!guideIntegre.ouvrir()) {
    montrerFenetre();
    guideIntegre.ouvrir();
  }
}

/* -- Langue de l'interface ------------------------------------------------------------ */

// Les pages servies par le serveur local lisent la langue dans l'agent utilisateur
// (« ULA-langue/en ») : cours.js (barre du haut) et l'accueil.
let agentDeBase: string | null = null;
function agentUtilisateur(): string {
  return `${agentDeBase} StudiesApp/${app.getVersion()} ULA-langue/${i18n.langue()} ULA-infobulle/${delaiInfobulle()} ULA-theme/${themeChoisi()}`;
}

// Changement de langue : agent utilisateur de toutes les pages, barre du haut et
// accueil prévenus (window.ulaLangue de cours.js), fenêtres de l'hôte prévenues
// (« i18n:changee »), menu de l'application refait par le programme des outils,
// menu de l'icône de la zone de notification refait.
const auditeursLangue = new Set<(code: Langue) => void>();
function surLangueChangee(code: Langue): void {
  if (agentDeBase) session.defaultSession.setUserAgent(agentUtilisateur());
  for (const f of BrowserWindow.getAllWindows()) {
    if (f.isDestroyed()) continue;
    if (agentDeBase) f.webContents.setUserAgent(agentUtilisateur());
    if (f.studiesAnnexe) {
      f.webContents.send('i18n:changee', code);
    } else {
      f.webContents
        .executeJavaScript(`window.ulaLangue && window.ulaLangue(${JSON.stringify(code)})`, false)
        .catch(() => {});
    }
  }
  integres.envoyer('i18n:changee', code);
  docIntegree.envoyer('i18n:changee', code);
  guideIntegre.envoyer('i18n:changee', code);
  for (const fn of auditeursLangue) {
    try {
      fn(code);
    } catch {
      /* tant pis */
    }
  }
  arrierePlan.rafraichir();
}
i18n.surChangement(surLangueChangee);

/** Recharge les fenêtres de cours qui affichent l'accueil général ou un accueil de domaine. */
function rechargerAccueils(): void {
  for (const f of BrowserWindow.getAllWindows()) {
    if (f.isDestroyed() || f.studiesAnnexe) continue;
    let chemin: string;
    try {
      chemin = new URL(f.webContents.getURL()).pathname;
    } catch {
      continue;
    }
    if (chemin === '/' || chemin === '/index.html' || /^\/explore\/[^/]+\/index\.html$/.test(chemin))
      f.webContents.reload();
  }
}

function redemarrer(): void {
  app.relaunch();
  app.quit();
}

/**
 * Appel à l'API du serveur local de l'outil de quiz (port de _outils/quiz/reglages.json).
 * La réponse n'est pas vérifiée : T est la forme décrite dans src/shared/api.ts.
 */
async function apiQuiz<T = unknown>(methode: string, route: string, corps?: unknown): Promise<T> {
  let port = 5178;
  try {
    const r = JSON.parse(fs.readFileSync(path.join(outils ?? '', 'quiz', 'reglages.json'), 'utf8')) as {
      port?: number;
    };
    port = r.port || port;
  } catch {
    /* port par défaut */
  }
  let r: Response;
  try {
    r = await fetch(`http://127.0.0.1:${port}/api/${route}`, {
      method: methode,
      // La langue de l'interface, pour que le serveur réponde dans cette langue
      headers: {
        'X-ULA-Langue': i18n.langue(),
        ...(corps ? { 'Content-Type': 'application/json', Origin: `http://127.0.0.1:${port}` } : {}),
      },
      body: corps ? JSON.stringify(corps) : undefined,
      signal: AbortSignal.timeout(route.startsWith('claude/') ? 180000 : 20000),
    });
  } catch (e) {
    throw new Error(t('m.serveurMuet'), { cause: e });
  }
  const d = (await r.json().catch(() => ({}))) as { erreur?: string };
  if (!r.ok) throw new Error(d.erreur || t('m.serveurErreur', { statut: r.status }));
  return d as T;
}

// Accueil, section « Soumissions reçues » (bouton des paramètres, clic sur une notification)
function ouvrirSoumissionsRecues(): boolean {
  integres.fermer();
  montrerFenetre();
  const f = BrowserWindow.getAllWindows().find((w) => !w.isDestroyed() && !w.studiesAnnexe);
  if (!f) return false;
  const fenetres = chargerOutil(path.join(outils ?? '', 'app', 'fenetres.js')) as {
    allerA: (f: BrowserWindow, page: string) => void;
  };
  fenetres.allerA(f, 'index.html#administration');
  return true;
}

type Reponse<K extends IpcChannel> = IpcResult<K> | Promise<IpcResult<K>>;

/** Commande d'une fenêtre (contrat IpcCommands de src/shared/api.ts). Les arguments viennent
 *  d'une page : chaque commande les vérifie ou les convertit avant usage. */
function traiter<K extends IpcChannel>(canal: K, fn: (...args: IpcArgs<K>) => Reponse<K>): void {
  ipcMain.handle(canal, (_evenement, ...args) => diagnostic.suivre(canal, () => fn(...(args as IpcArgs<K>))));
}

/** Même chose, pour une commande qui a besoin de la page qui l'envoie. */
function traiterDepuis<K extends IpcChannel>(
  canal: K,
  fn: (emetteur: WebContents, ...args: IpcArgs<K>) => Reponse<K>,
): void {
  ipcMain.handle(canal, (evenement, ...args) =>
    diagnostic.suivre(canal, () => fn(evenement.sender, ...(args as IpcArgs<K>))),
  );
}

/** Objet reçu d'une page, ou objet vide. */
function objet(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
}

/**
 * Modification des paramètres demandée par une fenêtre : seulement ce qu'elle a le droit de
 * changer, valeurs vérifiées. Ni la clé d'API, ni la liste des dossiers de raccourcis, ni le
 * dossier des données (qui passe par donnees:choisir), ni la langue, ni la synchronisation.
 */
function modificationPermise(partiel: unknown): Record<string, unknown> {
  const p = objet(partiel);
  const sur: Record<string, unknown> = {};
  for (const [cle, valeur] of Object.entries(p)) {
    if (['raccourcis', 'cours', 'donnees', 'miseAJourAuto', 'synchro', 'langue'].includes(cle)) continue;
    sur[cle] = valeur;
  }
  for (const f of ['claude', 'codex', 'gemini'] as const)
    if (p[f]) sur[f] = { mode: objet(p[f]).mode === 'cle' ? 'cle' : 'compte' };
  if (p.affichage) {
    const a = objet(p.affichage);
    const affichage: Record<string, unknown> = {};
    if (a.echelle !== undefined) affichage.echelle = echelleValide(a.echelle);
    if (a.infobulle !== undefined) affichage.infobulle = infobulleValide(a.infobulle);
    if (a.theme !== undefined) affichage.theme = themeValide(a.theme);
    if (a.scroll !== undefined) affichage.scroll = smoothScroll.validMode(a.scroll);
    sur.affichage = affichage;
  }
  if (p.arrierePlan) sur.arrierePlan = { fermeture: objet(p.arrierePlan).fermeture !== false };
  // Mises à jour (2.14.1) : seulement les choix de l'utilisateur, pas l'historique
  if (p.updates) {
    const u = objet(p.updates);
    const updates: Record<string, unknown> = {};
    for (const k of ['autoCheck', 'autoDownload', 'installOnQuit', 'showNotes'])
      if (u[k] !== undefined) updates[k] = u[k] !== false;
    if (u.intervalMinutes !== undefined) updates.intervalMinutes = majs.intervalleValide(u.intervalMinutes);
    sur.updates = updates;
  }
  return sur;
}

/** Dossier choisi dans une boîte du système, depuis la fenêtre d'où vient la demande. */
async function choisirDossier(emetteur: WebContents, options: Electron.OpenDialogOptions): Promise<string | null> {
  const parent = fenetreDe(emetteur);
  const r = parent ? await dialog.showOpenDialog(parent, options) : await dialog.showOpenDialog(options);
  return r.canceled ? null : (r.filePaths[0] ?? null);
}

function enregistrerIpc(): void {
  traiter('app:info', () => ({
    nom: NOM,
    version: app.getVersion(),
    electron: process.versions.electron,
    plateforme: process.platform,
    installee: app.isPackaged,
    donnees: app.getPath('userData'),
    racine,
    outils,
    modeDonnees,
    releases: URL_RELEASES,
    versionsOutils: donnees.versions(),
    dossierLocal: donnees.dossierOutilsLocal(),
    dossierParDefaut: donnees.dossierParDefaut(),
    journaux: diagnostic.dossier(),
    journal: logger.file(),
    zoneNotification: arrierePlan.zone(),
    intervallesMaj: majs.INTERVALLES_MIN,
  }));
  traiter('app:redemarrer', () => redemarrer());
  traiter('app:ouvrir-dossier', (quoi) => {
    const dossiers: Record<DossierOuvrable, string | null> = {
      parametres: app.getPath('userData'),
      donnees: racine,
      outils,
      local: donnees.dossierOutilsLocal(),
      journaux: diagnostic.dossier(),
    };
    const dossier = Object.hasOwn(dossiers, quoi) ? dossiers[quoi] : null;
    return dossier ? shell.openPath(dossier) : false;
  });
  traiter('app:ouvrir-releases', () => shell.openExternal(URL_RELEASES));
  traiter('app:ouvrir-journal', () => logger.openLog());
  traiterDepuis('app:signaler', (emetteur) => logger.reportProblem(fenetreDe(emetteur)));

  traiter('reglages:lire', () => reglages.publics());
  traiter('reglages:modifier', (partiel) => {
    const sur = modificationPermise(partiel);
    const r = reglages.publics(reglages.modifier(sur));
    const a = objet(sur.affichage);
    if (a.echelle !== undefined) annoncerEchelle();
    if (a.infobulle !== undefined) annoncerInfobulle();
    if (a.theme !== undefined) annoncerTheme();
    if (a.scroll !== undefined) annoncerDefilement();
    return r;
  });
  traiter('fenetre:ecrans', () => lancement.ecrans());
  traiter('fenetre:bornes', (): Rectangle | null => {
    const f = BrowserWindow.getAllWindows().find((w) => !w.studiesAnnexe && !w.isDestroyed());
    return f ? f.getNormalBounds() : null;
  });

  traiterDepuis('donnees:choisir', async (emetteur) => {
    const dossier = await choisirDossier(emetteur, {
      title: t('m.donnees.titre'),
      properties: ['openDirectory', 'createDirectory'],
    });
    if (!dossier) return { ok: false as const, annule: true };
    reglages.modifier({
      donnees: { dossier, deplacement: '' },
      cours: { mode: 'integre', dossier: '' },
    });
    return { ok: true as const, dossier, depot: donnees.estDepot(dossier) };
  });
  traiter('donnees:defaut', () => {
    reglages.modifier({ donnees: { dossier: '', deplacement: '' }, cours: { mode: 'integre', dossier: '' } });
    return { ok: true, dossier: donnees.dossierParDefaut() };
  });
  // « Déplacer… » : copie vérifiée au prochain démarrage, avant le serveur local.
  // Un dossier choisi qui n'est pas vide reçoit un sous-dossier « ULA ».
  traiterDepuis('donnees:deplacer', async (emetteur) => {
    const choisi = await choisirDossier(emetteur, {
      title: t('m.deplacement.choisir'),
      defaultPath: donnees.dossierLocalApp(),
      properties: ['openDirectory', 'createDirectory'],
    });
    if (!choisi) return { ok: false as const, annule: true };
    let cible = choisi;
    let raison = deplacement.empechement(racine, cible);
    if (raison === 'cible-non-vide') {
      cible = path.join(cible, 'ULA');
      raison = deplacement.empechement(racine, cible);
    }
    if (raison) return { ok: false as const, message: t(`m.deplacement.raison.${raison}`, { cible }) };
    reglages.modifier({ donnees: { deplacement: cible } });
    return { ok: true as const, dossier: cible };
  });

  // Profils : par l'API du serveur local (extension ula), comme l'accueil
  traiter('profils:etat', () => apiQuiz<EtatProfils>('GET', 'ula/etat'));
  // Un profil créé, choisi ou renommé depuis les paramètres ou le guide : les accueils
  // ouverts se rechargent pour le montrer (sinon l'accueil demanderait encore un nom)
  const puisAccueils = <T>(promesse: Promise<T>): Promise<T> =>
    promesse.then((r) => {
      rechargerAccueils();
      return r;
    });
  traiter('profils:choisir', (nom) => puisAccueils(apiQuiz<EtatProfils>('PUT', 'ula/profil', { nom: String(nom) })));
  traiter('profils:creer', (nom, cursus, telecharger) =>
    puisAccueils(
      apiQuiz<ResultatCreationProfil>('POST', 'ula/profils', {
        nom: String(nom),
        cursus: cursus ? String(cursus) : null,
        telecharger: telecharger !== false,
      }),
    ),
  );
  traiter('profils:cursus', () =>
    apiQuiz<{ cursus?: CursusExemple[] }>('GET', 'ula/catalogue')
      .then((c) => c.cursus || [])
      .catch(() => []),
  );
  traiter('profils:renommer', (ancien, nouveau) =>
    puisAccueils(
      apiQuiz<EtatProfils>('POST', 'ula/profils/renommer', { ancien: String(ancien), nouveau: String(nouveau) }),
    ),
  );

  traiter('raccourcis:statut', () => raccourcis.statut());
  traiter('raccourcis:creer', (id, options) =>
    raccourcis.creer(String(id), { confirmReplace: Boolean(options && options.confirmReplace) }),
  );
  traiter('raccourcis:supprimer', (id) => raccourcis.supprimer(String(id)));
  traiter('raccourcis:afficher', (id) => raccourcis.afficher(String(id)));
  traiterDepuis('raccourcis:choisir', (emetteur) => raccourcis.choisirDossier(fenetreDe(emetteur)));
  traiter('raccourcis:oublier', (id) => raccourcis.oublierDossier(String(id)));

  traiter('claude:statut', () => claude.statut(outils));
  traiter('claude:connecter', () => claude.connecter(outils));
  traiter('claude:deconnecter', () => claude.deconnecter(outils));
  traiter('claude:cle', (valeur) => claude.enregistrerCle(valeur));
  traiter('claude:lien', (nom) => claude.ouvrirLien(String(nom)));
  // ChatGPT (Codex CLI) et Gemini (Gemini CLI) : l'outil est géré par le serveur local
  traiter('ia:statut', (f) => ia.statut(String(f), apiQuiz));
  traiter('ia:connecter', (f) => apiQuiz('POST', 'ia/connecter', { f: String(f) }));
  traiter('ia:deconnecter', (f) => apiQuiz('POST', 'ia/deconnecter', { f: String(f) }));
  traiter('ia:cle', (f, valeur) => ia.enregistrerCle(String(f), valeur));
  traiter('ia:lien', (f, nom) => ia.ouvrirLien(String(f), String(nom)));

  // Réglages de l'outil de quiz (modèles de Claude par usage, chemin de Claude Code,
  // exécution du code) : lus et modifiés par l'API du serveur local
  traiter('quiz:etat', () => apiQuiz<EtatQuiz>('GET', 'etat?forcer=1'));
  traiter('quiz:reglages', (r) => apiQuiz<ReglagesQuiz>('PUT', 'reglages', r));
  traiter('quiz:tester', (usage) => apiQuiz<IpcResult<'quiz:tester'>>('POST', 'claude/test', { usage: String(usage) }));
  traiter('quiz:ia', () => apiQuiz<IaConnectees>('GET', 'ia/connectees?forcer=1'));

  // Soumissions reçues (installation de l'administrateur du catalogue)
  traiter('admin:statut', () => adminSoumissions.statut());
  traiter('admin:jeton', (valeur) => adminSoumissions.enregistrer(valeur, apiQuiz));
  traiter('admin:ouvrir', () => ouvrirSoumissionsRecues());
  traiter('admin:intervalle', (minutes) => adminSoumissions.definirIntervalle(minutes));
  traiter('admin:verifier', () => adminSoumissions.verifier().then(() => adminSoumissions.statut()));

  // Synchronisation du dossier des données (dépôt Git suivi)
  traiter('synchro:statut', () => synchro.statut());
  traiter('synchro:maintenant', () => synchro.synchroniser());
  traiter('synchro:auto', (valeur) => synchro.definirAuto(valeur === true));

  // Langue de l'interface (src/shared/i18n)
  traiter('i18n:textes', () => ({
    langue: i18n.langue(),
    locale: i18n.locale(),
    langues: i18n.LANGUES.map(({ code, nom }) => ({ code, nom })),
    textes: i18n.dictionnaire(),
  }));
  traiter('i18n:definir', (code) => i18n.definir(String(code)));

  // Documentation et paramétrage guidé
  traiter('aide:documentation', (page) => ouvrirDocumentation(page ? String(page) : undefined));
  traiter('aide:guide', () => ouvrirGuide());
  traiter('aide:parametres', (section) => ouvrirParametres(section ? String(section) : undefined));
  traiterDepuis('aide:fermer', (emetteur) => {
    if (emetteur === integres.contenu()) return integres.fermer();
    if (emetteur === docIntegree.contenu()) return docIntegree.fermer();
    if (emetteur === guideIntegre.contenu()) return guideIntegre.fermer();
    const f = BrowserWindow.fromWebContents(emetteur);
    if (f && f.studiesAnnexe) f.close();
  });
  traiter('doc:sommaire', () => doc.sommaire(i18n.langue()));
  traiter('doc:page', (id) => doc.page(i18n.langue(), String(id)));
  traiter('doc:chercher', (texte) => doc.chercher(i18n.langue(), String(texte || '')));
  traiter('doc:lien', (url) => {
    if (/^https:\/\//i.test(String(url))) void shell.openExternal(String(url));
  });

  traiter('maj:verifier', () => majs.verifier());
  traiter('maj:statut', () => majs.statut());
  traiter('maj:installer', () => majs.installerMaintenant());
  traiter('maj:telecharger', () => majs.telecharger());
  // Nouveautés : celles qui attendent depuis le démarrage (une fois), sinon celles de la
  // version installée
  traiter('maj:nouveautes', () => {
    const plage = nouveautesEnAttente || { from: null, to: app.getVersion() };
    const enAttente = Boolean(nouveautesEnAttente);
    nouveautesEnAttente = null;
    let sections = whatsNew.notesBetween(whatsNew.readChangelog(i18n.langue()), plage.from, plage.to);
    if (!enAttente) sections = sections.slice(0, 1);
    return { enAttente, from: plage.from, to: plage.to, sections };
  });
}

/* -- Démarrage --------------------------------------------------------------------- */

/* -- Arrière-plan et mises à jour ---------------------------------------------------- */

// Montre la fenêtre des cours (icône de la zone de notification, nouveau lancement)
function montrerFenetre(): void {
  const f = BrowserWindow.getAllWindows().find((w) => !w.isDestroyed() && !w.studiesAnnexe);
  if (!f) return;
  if (f.isMinimized()) f.restore();
  f.show();
  f.focus();
}

// Fenêtre cachée par la croix : les paramètres se ferment avec elle, la bulle
// s'affiche la première fois, et la recherche de mise à jour est examinée peu après
function fenetreCachee(): void {
  integres.fermer();
  docIntegree.fermer();
  guideIntegre.fermer();
  majs.bientot();
  if (reglages.lire().arrierePlan.bulleMontree) return;
  arrierePlan.annoncer();
  try {
    reglages.modifier({ arrierePlan: { bulleMontree: true } });
  } catch {
    /* elle reviendra */
  }
}

// Nouveautés de la version lancée, montrées une fois dans les paramètres (whats-new.js)
let nouveautesEnAttente: { from: string | null; to: string } | null = null;

// Résultat de la dernière recherche, gardé dans les réglages et affiché dans la carte
const ETATS_FINAUX: readonly EtatMaj[] = ['a-jour', 'disponible', 'erreur', 'indisponible'];
function noterRecherche(statut: StatutMaj): void {
  if (!ETATS_FINAUX.includes(statut.etat)) return;
  const lastCheck: DerniereRecherche = { at: statut.a || new Date().toISOString(), state: statut.etat };
  if (statut.version) lastCheck.version = statut.version;
  if (statut.message) lastCheck.message = statut.message;
  try {
    reglages.modifier({ updates: { lastCheck } });
  } catch {
    /* notée à la prochaine recherche */
  }
}

// Une seule notification par version prête (ou trouvée, sans téléchargement automatique)
const versionsAnnoncees = new Set<string>();
function surStatutMaj(statut: StatutMaj): void {
  for (const f of BrowserWindow.getAllWindows()) if (!f.isDestroyed()) f.webContents.send('maj:statut', statut);
  integres.envoyer('maj:statut', statut);
  arrierePlan.rafraichir();
  noterRecherche(statut);
  const u = reglages.lire().updates;
  const aTelecharger = statut.etat === 'disponible' && u.autoDownload === false;
  if ((statut.etat !== 'pret' && !aTelecharger) || !statut.version) return;
  const cle = statut.etat + ':' + statut.version;
  if (versionsAnnoncees.has(cle)) return;
  versionsAnnoncees.add(cle);
  if (!Notification.isSupported()) return;
  const n = new Notification({
    title: t(aTelecharger ? 'm.maj.titreDisponible' : 'm.maj.titre', { version: statut.version }),
    body: t(aTelecharger ? 'm.maj.texteDisponible' : u.installOnQuit === false ? 'm.maj.texteManuel' : 'm.maj.texte'),
  });
  n.on('click', () => {
    montrerFenetre();
    ouvrirParametres('mises-a-jour');
  });
  n.show();
}

/** Ce que l'hôte publie pour le programme des outils (_outils/app : fenetres.js, menu.js,
 *  serveur.js, textes.js), qui le lit dans global.studiesHote. */
export interface HoteEtudes {
  version: string;
  idApp: string;
  nom: string;
  racine: string;
  /** Fenêtre principale au lancement. */
  etatFenetre: () => { bornes: Rectangle; agrandie: boolean };
  /** Échelle de l'interface (facteur, 1 = 100 %) et abonnement à ses changements. */
  echelle: () => number;
  surEchelle: (fn: (facteur: number) => void) => void;
  ouvrirParametres: (section?: string) => void;
  verifierMiseAJour: () => void;
  garderEnArrierePlan: () => boolean;
  fenetreCachee: () => void;
  quitterAnnule: () => void;
  montrerFenetre: () => void;
  synchroniserMaintenant: () => void;
  langue: () => Langue;
  surLangue: (fn: (code: Langue) => void) => void;
  ouvrirDocumentation: (page?: string) => void;
  ouvrirGuide: () => void;
  quitterApplication: () => void;
  log: { info: typeof logger.info; warn: typeof logger.warn; error: typeof logger.error };
  showError: (options: ErrorOptions) => Promise<number>;
  reportProblem: () => Promise<boolean>;
  logFile: () => string;
}

declare global {
  var studiesHote: HoteEtudes | undefined;
}

async function demarrer(): Promise<void> {
  diagnostic.demarrer();
  enregistrerIpc();
  majs.init(surStatutMaj, () => reglages.lire().updates);

  // Premier écran après l'installation : le choix de la langue
  if (!i18n.choisie()) await choixLangue.demander();

  await preparerDossier();
  const choix = await dossierDesDonnees();
  if (!choix) return app.quit();
  // Ancien réglage « cours » (Studies 1.x) ou dossier renommé : le dossier retenu est
  // noté dans le nouveau réglage, une fois pour toutes
  const r0 = reglages.lire();
  // (sauf l'ancien Documents/ULA après une migration échouée : elle sera retentée)
  if (
    choix.racine !== donnees.dossierParDefaut() &&
    choix.racine !== donnees.ancienDossierParDefaut() &&
    r0.donnees.dossier !== choix.racine
  ) {
    reglages.modifier({ donnees: { dossier: choix.racine }, cours: { mode: 'integre', dossier: '' } });
  }
  racine = choix.racine;
  outils = choix.outils;
  modeDonnees = choix.mode;
  // Le serveur local (et tout ce qu'il lance) lit la racine des données dans ULA_RACINE
  process.env.ULA_RACINE = racine;

  installerPglite();
  claude.appliquer();
  ia.appliquer();
  adminSoumissions.appliquer();
  adminSoumissions.suivre({ ouvrir: () => ouvrirSoumissionsRecues() });
  nettoyerAnciensRaccourcis();

  // Les pages reconnaissent l'application installée à son agent utilisateur et ajoutent
  // alors le bouton « Paramètres » à leur barre (_outils/charte/assets/cours.js)
  // La langue y figure aussi (« ULA-langue/fr »), pour la barre du haut et l'accueil
  agentDeBase = session.defaultSession.getUserAgent();
  session.defaultSession.setUserAgent(agentUtilisateur());

  const hote: HoteEtudes = {
    version: app.getVersion(),
    idApp: ID_APP,
    nom: NOM,
    racine,
    // Fenêtre principale au lancement : { bornes, agrandie }
    etatFenetre: () => lancement.etatInitial(reglages.lire().fenetre),
    // Échelle de l'interface (facteur, 1 = 100 %) et abonnement à ses changements
    echelle: facteurEchelle,
    surEchelle: (fn: (facteur: number) => void) => {
      if (typeof fn === 'function') auditeursEchelle.add(fn);
    },
    ouvrirParametres,
    verifierMiseAJour: () => {
      ouvrirParametres('mises-a-jour');
      void majs.verifier();
    },
    // Arrière-plan (2.4.0) : la croix de la dernière fenêtre la cache seulement
    // (fenetres.js), tant que l'application n'est pas en train de quitter
    garderEnArrierePlan: () => arrierePlan.garder(),
    fenetreCachee,
    quitterAnnule: () => arrierePlan.quitterAnnule(),
    montrerFenetre,
    // Bouton nuage de la barre des pages (/_app/synchro, fenetres.js)
    synchroniserMaintenant: () => {
      void synchro.synchroniser();
    },
    // Langue de l'interface (2.6.0) : code (« fr », « en »), abonnement aux changements
    langue: () => i18n.langue(),
    surLangue: (fn: (code: Langue) => void) => {
      if (typeof fn === 'function') auditeursLangue.add(fn);
    },
    // Documentation (F1, bouton « ? » de la barre des pages : /_app/aide) et
    // paramétrage guidé (/_app/guide)
    ouvrirDocumentation: (page?: string) => {
      ouvrirDocumentation(page);
    },
    ouvrirGuide: () => {
      ouvrirGuide();
    },
    // Bouton « Quitter » de la barre des pages (/_app/quitter, 2.11.0) : ferme vraiment
    // l'application, même quand la croix la garde en arrière-plan
    quitterApplication: () => app.quit(),
    // Journal et erreurs (2.14.0, logger.ts) : le programme des outils note ses erreurs
    // dans le journal de l'application et affiche la même boîte d'erreur
    log: { info: logger.info, warn: logger.warn, error: logger.error },
    showError: (options: ErrorOptions) => logger.showError(options),
    reportProblem: () => logger.reportProblem(),
    logFile: () => logger.file(),
  };
  global.studiesHote = hote;

  try {
    chargerOutil(path.join(choix.outils, 'app', 'principal.js'));
  } catch (e) {
    const err = e instanceof Error ? e : new Error(String(e));
    logger.showErrorSync({
      title: NOM,
      scope: 'tools',
      message: t('m.erreur.outils'),
      detail: t('m.erreur.outilsAide'),
      error: Object.assign(err, { message: `${err.message} (${choix.outils})` }),
    });
    return app.quit();
  }

  arrierePlan
    .demarrer({
      ouvrir: montrerFenetre,
      documentation: () => ouvrirDocumentation(),
      verifierMiseAJour: () => {
        montrerFenetre();
        hote.verifierMiseAJour();
      },
      installer: () => majs.installerMaintenant(),
      majStatut: () => majs.statut(),
      synchro: () => synchro.statut(),
      synchroniser: () => synchro.synchroniser(),
      actif: () => reglages.lire().arrierePlan.fermeture !== false,
    })
    .catch((e: Error) => diagnostic.noter('icône de la zone de notification impossible : ' + e.message));

  if (reglages.lire().updates.autoCheck !== false) setTimeout(() => void majs.verifier(), 4000);
  majs.demarrerPeriodique({
    actif: () => reglages.lire().updates.autoCheck !== false,
    journal: diagnostic.noter,
  });
  // Première ouverture d'une nouvelle version : ses nouveautés, une fois
  nouveautesEnAttente = whatsNew.checkAtStartup(reglages);
  if (nouveautesEnAttente) setTimeout(() => ouvrirParametres('mises-a-jour'), 2500);

  // Dépôt d'ula de l'auteur du catalogue : seule la progression est committée seule ;
  // dossier des données devenu dépôt : tout, sauf le catalogue
  synchro
    .demarrer({
      racine: choix.racine,
      mode: choix.mode === 'depot' ? 'progression' : 'tout',
      reglages,
      journal: diagnostic.noter,
      ouvrirParametres: (section) => {
        montrerFenetre();
        ouvrirParametres(section);
      },
      surStatut: () => arrierePlan.rafraichir(),
    })
    .catch((e: Error) => diagnostic.noter('synchronisation impossible : ' + e.message));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  void app.whenReady().then(demarrer);
}
