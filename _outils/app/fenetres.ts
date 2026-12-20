/* Les fenêtres de Studies, et ce qu'un navigateur donne d'office et qu'Electron
   laisse à l'application : liens externes, menu du clic droit, zoom à la
   molette, avertissement avant de quitter une page non enregistrée, boutons
   latéraux de la souris, impression, recherche dans la page.

   Chaque fenêtre affiche les pages du serveur local dans un rendu isolé
   (sandbox, sans Node) : tout ce qui sort de cette origine part dans le
   navigateur du système. */

import electron = require('electron');
import fs = require('fs');
import path = require('path');
import serveur = require('./serveur');
import barreDeSecours = require('./secours');
import textes = require('./textes');

const { app, BrowserWindow, Menu, WebContentsView, clipboard, dialog, ipcMain, nativeTheme, screen, session, shell } =
  electron;
const { t, langue } = textes;

type Fenetre = electron.BrowserWindow;
type Page = electron.WebContents;
type Bornes = Partial<electron.Rectangle>;

/** fenetre.json : la fenêtre et la page à la dernière fermeture. */
interface Etat {
  bornes?: electron.Rectangle;
  maximisee?: boolean;
  zoom?: number;
  page?: string | null;
}

const ICONE = path.join(__dirname, 'assets', 'icone.png');
const ETAT = path.join(app.getPath('userData'), 'fenetre.json');
// Page de départ : l'accueil (profils, cursus, catalogue), servi à la place de index.html
const PORTAIL = 'index.html';
const TAILLE = { width: 1280, height: 860 };
const RECHERCHE = { largeur: 360, hauteur: 48, marge: 16, haut: 60 };
const PERMISSIONS = new Set(['clipboard-read', 'clipboard-sanitized-write', 'fullscreen']);

let origine: string | null = null; // « http://127.0.0.1:5178 », connue une fois le serveur prêt

/* Page ou fenêtre : état mémorisé ------------------------------------------------ */

function lireEtat(): Etat {
  try {
    return JSON.parse(fs.readFileSync(ETAT, 'utf8')) as Etat;
  } catch (e) {
    return {};
  }
}

function enregistrerEtat(f: Fenetre): void {
  const etat: Etat = {
    bornes: f.getNormalBounds(),
    maximisee: f.isMaximized(),
    zoom: f.webContents.getZoomLevel(),
    page: f.pageCourante || null,
  };
  try {
    fs.writeFileSync(ETAT, JSON.stringify(etat, null, 2));
  } catch (e) {
    /* tant pis pour cette fois */
  }
}

// Une position enregistrée sur un écran débranché ne doit pas perdre la fenêtre
function bornesValides(b: electron.Rectangle | undefined): Bornes {
  if (!b) return TAILLE;
  const visible = screen
    .getAllDisplays()
    .some(
      ({ workArea: z }) => b.x + 100 > z.x && b.x + 100 < z.x + z.width && b.y + 20 > z.y && b.y + 20 < z.y + z.height,
    );
  return visible ? b : { width: b.width, height: b.height };
}

/* Liens ------------------------------------------------------------------------- */

function interne(url: string): boolean {
  try {
    return new URL(url).origin === origine;
  } catch (e) {
    return false;
  }
}

// La visionneuse occupe toute la fenêtre, sans barre ni « Précédent » : un PDF s'ouvre
// à part, et le fermer ramène à la page
function estPdf(url: string): boolean {
  return new URL(url).pathname.toLowerCase().endsWith('.pdf');
}

function versNavigateur(url: string): void {
  if (/^(https?|mailto):/i.test(url)) void shell.openExternal(url);
}

// Boutons « Paramètres » et nuage (synchronisation) de la barre des pages
// (charte/assets/cours.js), dans l'application installée seulement : ils ouvrent les
// paramètres de l'hôte (posés par-dessus la page depuis la 2.6.2), ou lui demandent
// de synchroniser maintenant
function parametres(url: string): boolean {
  const hote = global.studiesHote;
  if (!hote || !interne(url)) return false;
  const u = new URL(url);
  if (u.pathname === '/_app/parametres' && typeof hote.ouvrirParametres === 'function') {
    hote.ouvrirParametres(u.hash.slice(1) || undefined);
    return true;
  }
  // Bouton « ? » de la barre des pages : documentation (2.6.0), ou paramétrage guidé
  if (u.pathname === '/_app/aide' && typeof hote.ouvrirDocumentation === 'function') {
    hote.ouvrirDocumentation(u.hash.slice(1) || undefined);
    return true;
  }
  if (u.pathname === '/_app/guide' && typeof hote.ouvrirGuide === 'function') {
    hote.ouvrirGuide();
    return true;
  }
  if (u.pathname === '/_app/quitter' && typeof hote.quitterApplication === 'function') {
    hote.quitterApplication();
    return true;
  }
  if (u.pathname === '/_app/synchro' && typeof hote.synchroniserMaintenant === 'function') {
    hote.synchroniserMaintenant();
    return true;
  }
  return false;
}

function brancherLiens(f: Fenetre): void {
  const page = f.webContents;
  page.on('will-navigate', (e, url) => {
    if (parametres(url)) {
      e.preventDefault();
      return;
    }
    if (interne(url) && !estPdf(url)) return;
    e.preventDefault();
    if (interne(url)) ouvrir(url);
    else versNavigateur(url);
  });
  page.setWindowOpenHandler(({ url }) => {
    if (parametres(url)) return { action: 'deny' };
    if (interne(url)) ouvrir(url);
    else versNavigateur(url);
    return { action: 'deny' };
  });
  const noter = (_e: unknown, url: string) => {
    if (interne(url) && !estPdf(url)) f.pageCourante = url;
  };
  page.on('did-navigate', noter);
  page.on('did-start-navigation', (d) => {
    if (d && d.isMainFrame && !d.isSameDocument) fermerRecherche(f);
  });
  page.on('did-navigate-in-page', noter);
}

/* Barre de secours -----------------------------------------------------------------
   Précédent et Suivant sont dans la barre des pages à la charte (cours.js), et le
   menu de la fenêtre est caché : sur une page sans cette barre (documentation
   Doxygen d'un TP, page HTML fournie par un enseignant, liste d'un dossier, erreur
   du serveur), rien ne permettait de revenir en arrière sans connaître Alt+←.
   Ces pages reçoivent donc une petite barre posée en bas à gauche : Précédent,
   Suivant, retour à la dernière page de cours de la fenêtre et Accueil. Elle vit
   dans une ombre fermée (shadow DOM) pour que la page ne la restyle pas ; son code
   est dans secours.js. */

const SECOURS = '(' + barreDeSecours.toString() + ')';

function accueil(url: string): boolean {
  const chemin = new URL(url).pathname;
  return chemin === '/' || chemin === '/' + PORTAIL;
}

function brancherSecours(f: Fenetre): void {
  const page = f.webContents;
  // Une page d'erreur du serveur peut avoir la barre : ce n'est pas un cours où revenir
  page.on('did-navigate', (_e, _url, code) => {
    f.statutPage = code;
  });
  page.on('did-finish-load', async () => {
    const url = page.getURL();
    if (!interne(url) || estPdf(url)) return;
    let aLaCharte: boolean;
    try {
      aLaCharte = await page.executeJavaScript("!!document.querySelector('.barre .bouton-precedent')");
    } catch (e) {
      return;
    }
    if (f.isDestroyed() || page.getURL() !== url) return;
    if (aLaCharte) {
      if (!accueil(url) && !((f.statutPage ?? 0) >= 400)) f.dernierCours = { url, titre: page.getTitle() };
      return;
    }
    const cours = f.dernierCours;
    const o = {
      navigation: t('secours.navigation'),
      precedent: t('menu.precedent'),
      suivant: t('menu.suivant'),
      accueil: t('menu.accueil'),
      adresseAccueil: origine + '/' + PORTAIL,
      cours: cours ? cours.url : undefined,
      retourCours: t('secours.retourCours'),
      retourCoursTitre: cours ? t('secours.retourCoursTitre', { titre: cours.titre }) : '',
    };
    page.executeJavaScript(SECOURS + '(' + JSON.stringify(o) + ')').catch(() => {});
  });
}

/* Comportements de navigateur ----------------------------------------------------- */

function brancherPage(f: Fenetre): void {
  const page = f.webContents;

  page.on('zoom-changed', (_e, sens) => page.setZoomLevel(page.getZoomLevel() + (sens === 'in' ? 0.5 : -0.5)));

  // Page avec un enregistrement en cours (suivi) : Electron bloquerait la fermeture sans rien dire
  page.on('will-prevent-unload', (e) => {
    const choix = dialog.showMessageBoxSync(f, {
      type: 'warning',
      title: 'Universal Learn Academy',
      message: t('dialogue.nonEnregistre'),
      buttons: [t('dialogue.quitterPage'), t('dialogue.rester')],
      defaultId: 1,
      cancelId: 1,
    });
    if (choix === 0) e.preventDefault();
  });

  f.on('app-command', (_e, commande) => {
    if (commande === 'browser-backward') page.navigationHistory.goBack();
    if (commande === 'browser-forward') page.navigationHistory.goForward();
  });

  page.on('context-menu', (_e, p) => Menu.buildFromTemplate(menuContextuel(page, p)).popup({ window: f }));

  page.on('found-in-page', (_e, r) => {
    if (f.recherche) f.recherche.webContents.send('recherche:resultat', r.activeMatchOrdinal, r.matches);
  });

  f.on('resize', () => placerRecherche(f));
}

function menuContextuel(page: Page, p: electron.ContextMenuParams): electron.MenuItemConstructorOptions[] {
  const m: electron.MenuItemConstructorOptions[] = [];
  for (const mot of p.dictionarySuggestions) m.push({ label: mot, click: () => page.replaceMisspelling(mot) });
  if (m.length) m.push({ type: 'separator' });
  if (p.linkURL) {
    if (interne(p.linkURL)) m.push({ label: t('contexte.nouvelleFenetre'), click: () => ouvrir(p.linkURL) });
    else m.push({ label: t('contexte.navigateur'), click: () => versNavigateur(p.linkURL) });
    m.push({ label: t('contexte.copierLien'), click: () => clipboard.writeText(p.linkURL) }, { type: 'separator' });
  }
  if (p.mediaType === 'image')
    m.push({ label: t('contexte.copierImage'), click: () => page.copyImageAt(p.x, p.y) }, { type: 'separator' });
  if (p.isEditable) {
    m.push({ label: t('menu.couper'), role: 'cut', enabled: p.editFlags.canCut });
    m.push({ label: t('menu.copier'), role: 'copy', enabled: p.editFlags.canCopy });
    m.push({ label: t('menu.coller'), role: 'paste', enabled: p.editFlags.canPaste });
    m.push({ label: t('menu.toutSelectionner'), role: 'selectAll' });
  } else if (p.selectionText) {
    m.push({ label: t('menu.copier'), role: 'copy' });
  } else if (!m.length) {
    m.push({
      label: t('menu.precedent'),
      enabled: page.navigationHistory.canGoBack(),
      click: () => page.navigationHistory.goBack(),
    });
    m.push({
      label: t('menu.suivant'),
      enabled: page.navigationHistory.canGoForward(),
      click: () => page.navigationHistory.goForward(),
    });
    m.push({ label: t('menu.recharger'), click: () => page.reload() });
  }
  if (m[m.length - 1].type === 'separator') m.pop();
  return m;
}

/* Recherche dans la page (Ctrl+F) ---------------------------------------------------
   Une petite vue posée sur la page : un champ placé dans la page elle-même
   perdrait le focus à chaque findInPage, et serait trouvé par la recherche. */

function placerRecherche(f: Fenetre): void {
  if (!f.recherche) return;
  const [largeur] = f.getContentSize();
  f.recherche.setBounds({
    x: Math.max(0, largeur - RECHERCHE.largeur - RECHERCHE.marge),
    y: RECHERCHE.haut,
    width: RECHERCHE.largeur,
    height: RECHERCHE.hauteur,
  });
}

// Fermée, la vue est retirée de la fenêtre (et non plus seulement masquée) : rien ne
// reste posé sur la page pour intercepter la molette, la souris ou le focus.
function rechercher(f: Fenetre): void {
  if (!f.recherche) {
    const vue = new WebContentsView({
      webPreferences: { preload: path.join(__dirname, 'recherche-pont.js'), contextIsolation: true, sandbox: true },
    });
    f.recherche = vue;
    vue.setBackgroundColor('#00000000');
    void vue.webContents.loadFile(path.join(__dirname, 'recherche.html'));
    f.once('closed', () => {
      if (f.recherche) f.recherche.webContents.close();
    });
  }
  const recherche = f.recherche;
  if (!f.rechercheAffichee) {
    f.contentView.addChildView(recherche);
    f.rechercheAffichee = true;
  }
  placerRecherche(f);
  recherche.setVisible(true);
  recherche.webContents.focus();
  // Textes dans la langue de l'application installée (français sans l'hôte)
  const textesRecherche = {
    langue: langue(),
    champ: t('recherche.champ'),
    aucun: t('recherche.aucun'),
    precedent: t('recherche.precedent'),
    precedentTitre: t('recherche.precedentTitre'),
    suivant: t('recherche.suivant'),
    suivantTitre: t('recherche.suivantTitre'),
    fermer: t('recherche.fermer'),
    fermerTitre: t('recherche.fermerTitre'),
  };
  recherche.webContents.send('recherche:ouvrir', textesRecherche);
}

function fermerRecherche(f: Fenetre): void {
  if (!f.recherche || !f.rechercheAffichee) return;
  f.webContents.stopFindInPage('keepSelection');
  f.recherche.setVisible(false);
  f.contentView.removeChildView(f.recherche);
  f.rechercheAffichee = false;
  f.webContents.focus();
}

function fenetreDeRecherche(emetteur: Page): Fenetre | undefined {
  return BrowserWindow.getAllWindows().find((f) => f.recherche && f.recherche.webContents === emetteur);
}

ipcMain.on('recherche:chercher', (e, texte: string, avant: boolean) => {
  const f = fenetreDeRecherche(e.sender);
  if (!f) return;
  if (texte) f.webContents.findInPage(texte, { forward: !avant, findNext: true });
  else f.webContents.stopFindInPage('clearSelection');
});

ipcMain.on('recherche:fermer', (e) => {
  const f = fenetreDeRecherche(e.sender);
  if (f) fermerRecherche(f);
});

/* Cadre de suivi des soumissions (application installée) ---------------------------
   Une petite vue posée en bas à droite de la fenêtre des cours, comme la recherche :
   elle reste en place quand on change de page. Elle apparaît dès qu'une soumission
   du profil est en cours (vérification, correction, envoi) ou finie et pas encore
   vue, et disparaît quand le cadre le demande. Sans l'application installée, l'accueil
   montre le même cadre dans une iframe. */

const CADRE = { largeur: 380, hauteur: 260, marge: 8, intervalle: 2500 };

function placerCadre(f: Fenetre): void {
  if (!f.cadre || f.isDestroyed()) return;
  const [largeur, hauteur] = f.getContentSize();
  const h = Math.max(60, Math.min(f.cadreHauteur || CADRE.hauteur, hauteur - 2 * CADRE.marge));
  const l = Math.min(CADRE.largeur, largeur - 2 * CADRE.marge);
  f.cadre.setBounds({
    x: Math.max(0, largeur - l - CADRE.marge),
    y: Math.max(0, hauteur - h - CADRE.marge),
    width: l,
    height: h,
  });
}

function montrerCadre(f: Fenetre): void {
  if (f.cadreAffiche || !origine) return;
  if (!f.cadre) {
    const vue = new WebContentsView({
      webPreferences: { preload: path.join(__dirname, 'cadre-pont.js'), contextIsolation: true, sandbox: true },
    });
    f.cadre = vue;
    vue.setBackgroundColor('#00000000');
    f.on('resize', () => placerCadre(f));
    f.once('closed', () => {
      if (f.cadre) f.cadre.webContents.close();
    });
  }
  // Invisible tant que le cadre n'a pas donné sa taille : une vue transparente
  // intercepterait quand même les clics sur la page
  const cadre = f.cadre;
  cadre.setVisible(false);
  f.contentView.addChildView(cadre);
  f.cadreAffiche = true;
  placerCadre(f);
  cadre.webContents.loadURL(origine + '/_outils/ula/cadre-soumission.html').catch(() => {});
}

function masquerCadre(f: Fenetre): void {
  if (!f.cadre || !f.cadreAffiche) return;
  f.cadre.setVisible(false);
  f.contentView.removeChildView(f.cadre);
  f.cadreAffiche = false;
}

function fenetreDuCadre(emetteur: Page): Fenetre | undefined {
  return BrowserWindow.getAllWindows().find((f) => f.cadre && f.cadre.webContents === emetteur);
}

ipcMain.on('cadre:taille', (e, hauteur: unknown) => {
  const f = fenetreDuCadre(e.sender);
  if (!f || !f.cadre || !f.cadreAffiche) return;
  f.cadreHauteur = Number(hauteur) || CADRE.hauteur;
  placerCadre(f);
  f.cadre.setVisible(true);
});
ipcMain.on('cadre:masquer', (e) => {
  const f = fenetreDuCadre(e.sender);
  if (f) masquerCadre(f);
});
ipcMain.on('cadre:ouvrir', (e, ancre: string) => {
  const f = fenetreDuCadre(e.sender);
  if (!f || !origine) return;
  if (f.isMinimized()) f.restore();
  f.show();
  void charger(f, origine + '/' + PORTAIL + (/^#[\w=-]*$/.test(ancre) ? ancre : ''));
});

// Soumissions actives du profil : le cadre apparaît sur les fenêtres des cours
let suiviCadre: NodeJS.Timeout | null = null;
function suivreSoumissions(): void {
  if (suiviCadre || !global.studiesHote) return;
  suiviCadre = setInterval(async () => {
    if (!origine) return;
    const fenetres = BrowserWindow.getAllWindows().filter((f) => !f.isDestroyed() && !f.studiesAnnexe && f.isVisible());
    if (!fenetres.length || fenetres.every((f) => f.cadreAffiche)) return;
    try {
      const r = await fetch(origine + '/api/ula/soumissions/actives', { signal: AbortSignal.timeout(4000) });
      const d = r.ok ? ((await r.json()) as { soumissions?: unknown[] }) : null;
      if (d && d.soumissions && d.soumissions.length) for (const f of fenetres) montrerCadre(f);
    } catch (e) {
      /* serveur occupé ou arrêté : on réessaiera */
    }
  }, CADRE.intervalle);
  suiviCadre.unref();
}

/* Impression -------------------------------------------------------------------- */

// Boîte d'erreur de l'application installée (journal, « Copier les détails », « Ouvrir le
// journal », logger.js de l'hôte) ; sans hôte (lancer-app.bat), la boîte d'Electron
function showError(
  f: Fenetre,
  { message, detail, error, fallback }: { message: string; detail: string; error: unknown; fallback: string },
): void {
  const hote = global.studiesHote;
  if (hote && typeof hote.showError === 'function') {
    hote.showError({ parent: f, scope: 'window', message, detail, error }).catch(() => {});
    return;
  }
  dialog.showErrorBox('Universal Learn Academy', fallback);
}

function imprimer(f: Fenetre): void {
  f.webContents.print({}, (ok, raison) => {
    if (!ok && raison !== 'Print job canceled')
      showError(f, {
        message: t('dialogue.impressionMessage'),
        detail: t('dialogue.impressionAide'),
        error: new Error(`print failed: ${raison}`),
        fallback: t('dialogue.impression', { raison }),
      });
  });
}

async function enregistrerPdf(f: Fenetre): Promise<void> {
  const nom =
    f
      .getTitle()
      .replace(/[\\/:*?"<>|]+/g, '-')
      .trim() || 'page';
  const r = await dialog.showSaveDialog(f, {
    title: t('dialogue.pdfTitre'),
    defaultPath: path.join(app.getPath('documents'), nom + '.pdf'),
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  });
  if (r.canceled) return;
  try {
    fs.writeFileSync(r.filePath, await f.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true }));
    void shell.openPath(r.filePath);
  } catch (e) {
    showError(f, {
      message: t('dialogue.pdfMessage'),
      detail: t('dialogue.pdfAide'),
      error: e,
      fallback: t('dialogue.pdfEchec', { message: (e as Error).message }),
    });
  }
}

/* Création ------------------------------------------------------------------------ */

function creer(bornes: Bornes): Fenetre {
  const f = new BrowserWindow({
    ...bornes,
    title: 'Universal Learn Academy',
    icon: ICONE,
    minWidth: 480,
    minHeight: 360,
    autoHideMenuBar: true,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#131417' : '#fafaf8',
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, plugins: true },
  });
  brancherLiens(f);
  brancherPage(f);
  brancherSecours(f);

  // Dernière fenêtre : la fermer arrête le serveur, et une génération de quiz avec lui.
  // Les fenêtres annexes de l'application installée (paramètres) ne comptent pas, et
  // se ferment avec la dernière fenêtre de cours.
  const autres = () => BrowserWindow.getAllWindows().filter((w) => w !== f && !w.studiesAnnexe);
  f.on('closed', () => {
    if (!BrowserWindow.getAllWindows().some((w) => !w.studiesAnnexe))
      BrowserWindow.getAllWindows().forEach((w) => w.close());
  });
  f.on('close', (e) => {
    if (autres().length) return;
    enregistrerEtat(f);
    // Application installée (2.4.0) : la croix cache la fenêtre, l'application reste
    // en arrière-plan avec son icône dans la zone de notification ; le serveur continue
    const hote = global.studiesHote;
    if (hote && typeof hote.garderEnArrierePlan === 'function' && hote.garderEnArrierePlan()) {
      e.preventDefault();
      fermerRecherche(f);
      if (f.isFullScreen()) f.setFullScreen(false);
      f.hide();
      if (typeof hote.fenetreCachee === 'function') hote.fenetreCachee();
      return;
    }
    if (f.fermetureConfirmee) return;
    e.preventDefault();
    void serveur.tachesMenacees().then(async (n) => {
      let quitter = !n;
      if (!quitter) {
        if (!f.isVisible()) f.show();
        const r = await dialog.showMessageBox(f, {
          type: 'warning',
          title: 'Universal Learn Academy',
          message: t('dialogue.generation'),
          detail: t('dialogue.generationDetail'),
          buttons: [t('dialogue.fermerQuandMeme'), t('dialogue.continuer')],
          defaultId: 1,
          cancelId: 1,
          noLink: true,
        });
        quitter = r.response === 0;
      }
      if (!quitter) {
        // « Continuer » : Quitter est abandonné, la croix doit de nouveau cacher la fenêtre
        if (hote && typeof hote.quitterAnnule === 'function') hote.quitterAnnule();
        return;
      }
      f.fermetureConfirmee = true;
      f.close();
    });
  });
  return f;
}

// loadURL échoue si une autre navigation l'interrompt (un clic avant la fin du
// chargement) : ce n'est pas une panne, et la page d'erreur dira le reste
function charger(f: Fenetre, url: string): Promise<void> {
  return f.loadURL(url).catch(() => {});
}

// Fenêtre de démarrage, affichée dès le lancement : le serveur met quelques secondes
// Dans l'application installée, la taille et la position viennent de ses paramètres
// (« Fenêtre au lancement ») ; sinon, de la dernière fermeture
function ecranAttente(): Fenetre {
  const etat = lireEtat();
  const hote = global.studiesHote;
  const lancement = hote && hote.etatFenetre ? hote.etatFenetre() : null;
  const f = creer(lancement ? lancement.bornes : bornesValides(etat.bornes));
  if (lancement ? lancement.agrandie : etat.maximisee) f.maximize();
  void f.loadFile(path.join(__dirname, 'demarrage.html'));
  // Texte d'attente dans la langue de l'application installée
  if (hote) f.webContents.once('did-finish-load', () => noter(f, t('demarrage')));
  return f;
}

function noter(f: Fenetre, ligne: string): void {
  if (f.isDestroyed() || origine) return;
  f.webContents.executeJavaScript('noter(' + JSON.stringify(ligne) + ')').catch(() => {});
}

function relier(adresse: string): void {
  origine = new URL(adresse).origin;
  suivreSoumissions();
}

// Rouvre la dernière page, si elle existe encore ; sinon l'accueil
async function afficherPageDeDepart(f: Fenetre): Promise<void> {
  const etat = lireEtat();
  let url = origine + '/' + PORTAIL;
  if (etat.page && interne(etat.page)) {
    const r = await fetch(etat.page, { method: 'HEAD' }).catch(() => null);
    if (r && r.ok) url = etat.page;
  }
  if (f.isDestroyed()) return;
  await charger(f, url);
  if (f.isDestroyed()) return;
  appliquerEchelle(f, etat);
  f.webContents.navigationHistory.clear(); // « Précédent » ne ramène pas à l'écran de démarrage
}

/* Échelle de l'interface ---------------------------------------------------------- */

// Application installée : l'échelle choisie dans les paramètres (« Automatique » =
// 100 %) s'applique à toutes les fenêtres ; Ctrl +/− reste un ajustement de la
// fenêtre, Ctrl+0 revient à l'échelle choisie. Sans hôte, ou avec un hôte qui ne
// connaît pas ce réglage (avant la version 2.3.0), le zoom mémorisé dans
// fenetre.json est repris comme avant.
function echelleChoisie(): number | null {
  const hote = global.studiesHote;
  return hote && typeof hote.echelle === 'function' ? hote.echelle() : null;
}

function appliquerEchelle(f: Fenetre, etat: Etat | null): void {
  if (f.isDestroyed()) return;
  const e = echelleChoisie();
  if (e) f.webContents.setZoomFactor(e);
  else f.webContents.setZoomLevel((etat && etat.zoom) || 0);
}

// Ctrl+0 : retour à l'échelle choisie
function echelleNormale(f: Fenetre): void {
  const e = echelleChoisie();
  if (e) f.webContents.setZoomFactor(e);
  else f.webContents.setZoomLevel(0);
}

// Nouvelle échelle choisie dans les paramètres : toutes les fenêtres des cours
function surNouvelleEchelle(e: number): void {
  for (const f of BrowserWindow.getAllWindows()) {
    if (!f.isDestroyed() && !f.studiesAnnexe) f.webContents.setZoomFactor(e);
  }
}
if (global.studiesHote && typeof global.studiesHote.surEchelle === 'function')
  global.studiesHote.surEchelle(surNouvelleEchelle);

function ouvrir(url: string): Fenetre {
  const f = creer(TAILLE);
  appliquerEchelle(f, lireEtat());
  void charger(f, url);
  return f;
}

// Depuis le menu : une page du site, dans la fenêtre active
function allerA(f: Fenetre, chemin: string): void {
  if (origine) void charger(f, origine + '/' + chemin);
}

function preparerSession(): void {
  session.defaultSession.setPermissionRequestHandler((_page, permission, reponse) =>
    reponse(PERMISSIONS.has(permission)),
  );
}

export = {
  PORTAIL,
  allerA,
  afficherPageDeDepart,
  echelleNormale,
  ecranAttente,
  enregistrerPdf,
  imprimer,
  noter,
  ouvrir,
  preparerSession,
  rechercher,
  relier,
};
