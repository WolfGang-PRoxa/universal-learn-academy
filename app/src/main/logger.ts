/* Journal de l'application (standard « Erreurs et logs » d'apps-hub, version 2.14.0) :
   <userData>\logs\universal-learn-academy.log (%APPDATA%\Universal Learn Academy\logs),
   jamais dans le dossier des données synchronisé. Chaque ligne porte la date, le niveau et
   la version ; rotation à 1 Mo sur 3 fichiers ; jetons, clés et dossier personnel masqués
   avant l'écriture (log-core.ts). gels.log (diagnostic.ts) reste à côté.

   Aussi : capture des erreurs non prévues (processus principal, fenêtres, processus
   enfants), boîte d'erreur commune (« Copier les détails », « Ouvrir le journal ») et
   « Signaler un problème » (issue préremplie sur le dépôt public, report.ts). */

import { app, BrowserWindow, clipboard, dialog, shell } from 'electron';
import type { MessageBoxOptions, MessageBoxSyncOptions, WebContents } from 'electron';
import os from 'node:os';
import path from 'node:path';

import { createLogFile, describe, formatLine, LOG_BASE, redact } from './log-core';
import type { Level, LogFile } from './log-core';
import { issueUrl } from './report';
import { DEPOT_PUBLIC } from './depot';
import { t } from './i18n';

export const REPORT_REPO = `${DEPOT_PUBLIC.proprietaire}/${DEPOT_PUBLIC.nom}`;
const REPORT_LOG_LINES = 50;

let logFile: LogFile | null = null;
let home = '';

export function dir(): string {
  return path.join(app.getPath('userData'), 'logs');
}

/** Prépare le journal ; à appeler dès que le dossier userData est fixé. */
export function init(): void {
  home = os.homedir();
  logFile = createLogFile({ dir: dir() });
  info(
    'app',
    `${app.isPackaged ? 'start' : 'start (development)'} ${app.getName()} ${app.getVersion()} — ` +
      `${systemName()}, Electron ${process.versions.electron}`,
  );
}

function systemName(): string {
  try {
    const name = process.platform === 'win32' ? os.version() : os.type();
    return `${name} ${os.release()} ${process.arch}`;
  } catch {
    return `${process.platform} ${process.arch}`;
  }
}

export const clean = (text: unknown): string => redact(text, { home: home || os.homedir() });

function write(level: Level, scope: string, args: unknown[]): void {
  const message = clean(args.map(describe).join(' '));
  const line = formatLine({ level, version: app.getVersion(), scope, message });
  if (!app.isPackaged && !process.env.ULA_QUIET_LOG) (level === 'INFO' ? process.stdout : process.stderr).write(line);
  if (logFile) logFile.write(line);
}

export const info = (scope: string, ...args: unknown[]): void => write('INFO', scope, args);
export const warn = (scope: string, ...args: unknown[]): void => write('WARN', scope, args);
export const error = (scope: string, ...args: unknown[]): void => write('ERROR', scope, args);

export function file(): string {
  return logFile ? logFile.file : path.join(dir(), `${LOG_BASE}.log`);
}

/** Dernières lignes du journal (déjà sans secrets), pour un signalement. */
export function tail(count = REPORT_LOG_LINES): string[] {
  return logFile ? logFile.tail(count).map(clean) : [];
}

export function openLog(): Promise<string> {
  return shell.openPath(file());
}

type BoxType = 'none' | 'info' | 'error' | 'question' | 'warning';

/** Options de showError / showErrorSync. */
export interface ErrorOptions {
  title?: string;
  message?: string;
  detail?: string;
  /** Cause technique, notée dans le journal et dans « Copier les détails ». */
  error?: unknown;
  scope?: string;
  parent?: BrowserWindow | null;
  type?: BoxType;
  buttons?: string[];
  cancelId?: number;
  /** L'appelant a déjà noté l'erreur dans le journal. */
  logged?: boolean;
}

interface PreparedError {
  type: BoxType;
  title: string;
  message: string;
  detail: string;
  own: number;
  buttons: string[];
  cancelId: number;
  details: string;
}

interface ConsoleEvent {
  level?: string | number;
  message?: string;
  lineNumber?: number;
  sourceId?: string;
}

/* -- Boîte d'erreur commune ------------------------------------------------------ */

function parentWindow(parent?: BrowserWindow | null): BrowserWindow | null {
  if (parent && !parent.isDestroyed()) return parent;
  const f = BrowserWindow.getFocusedWindow();
  return f && !f.isDestroyed() ? f : null;
}

/**
 * Message d'erreur pour l'utilisateur : ce qui s'est passé (message) et quoi faire
 * (detail), dans sa langue, sans trace technique. La cause technique (error) va dans le
 * journal et dans « Copier les détails ». Renvoie une promesse résolue à la fermeture.
 * buttons : boutons propres à l'appel, placés avant « Copier les détails » et « Ouvrir
 * le journal » ; la promesse donne alors l'indice du bouton choisi parmi eux.
 */
export async function showError(options: ErrorOptions = {}): Promise<number> {
  const o = prepareError(options);
  for (;;) {
    const parent = parentWindow(options.parent);
    const box: MessageBoxOptions = {
      type: o.type,
      title: o.title,
      message: o.message,
      detail: o.detail,
      buttons: o.buttons,
      defaultId: 0,
      cancelId: o.cancelId,
      noLink: true,
    };
    const { response } = parent ? await dialog.showMessageBox(parent, box) : await dialog.showMessageBox(box);
    if (!handleErrorButton(o, response)) return response;
  }
}

/** Même boîte, bloquante (démarrage, avant la fenêtre des cours). */
export function showErrorSync(options: ErrorOptions = {}): number {
  const o = prepareError(options);
  for (;;) {
    const syncBox: MessageBoxSyncOptions = {
      type: o.type,
      title: o.title,
      message: o.message,
      detail: o.detail,
      buttons: o.buttons,
      defaultId: 0,
      cancelId: o.cancelId,
      noLink: true,
    };
    const response = dialog.showMessageBoxSync(syncBox);
    if (!handleErrorButton(o, response)) return response;
  }
}

function prepareError({
  title,
  message,
  detail = '',
  error: cause,
  scope = 'app',
  type = 'error',
  buttons,
  cancelId,
  logged,
}: ErrorOptions): PreparedError {
  const technical = cause ? clean(describe(cause)) : '';
  if (logged) {
    /* déjà noté par l'appelant */
  } else if (cause) error(scope, String(message || ''), '—', cause);
  else if (type === 'error') error(scope, String(message || ''));
  else warn(scope, String(message || ''));
  const own = buttons && buttons.length ? buttons : [t('m.erreur.ok')];
  return {
    type,
    title: title || app.getName(),
    message: String(message || t('m.erreur.inconnue')),
    detail: String(detail || ''),
    own: own.length,
    buttons: [...own, t('m.erreur.copier'), t('m.erreur.journal')],
    cancelId: cancelId === undefined ? 0 : cancelId,
    // Détails copiés : le message, sa suite, la cause technique et la version
    details: [
      String(message || ''),
      String(detail || ''),
      technical,
      `Universal Learn Academy ${app.getVersion()} — ${systemName()}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  };
}

// true : la boîte doit se rouvrir (copie faite) ; false : choix final
function handleErrorButton(o: PreparedError, response: number): boolean {
  if (response === o.own) {
    clipboard.writeText(clean(o.details).slice(0, 20000));
    return true;
  }
  if (response === o.own + 1) {
    void openLog();
    return false;
  }
  return false;
}

/* -- Erreurs non prévues ------------------------------------------------------------ */

let lastUnexpected = 0;

function unexpected(scope: string, failure: unknown): void {
  error(scope, 'unexpected error —', failure);
  // Une seule boîte toutes les 10 s : une erreur répétée ne doit pas en empiler
  const now = Date.now();
  if (now - lastUnexpected < 10000 || !app.isReady()) return;
  lastUnexpected = now;
  showError({
    message: t('m.erreur.imprevue'),
    detail: t('m.erreur.imprevueAide'),
    error: failure,
    scope,
    logged: true,
  }).catch(() => {});
}

const CONSOLE_LEVELS: Record<string | number, string> = {
  3: 'error',
  error: 'error',
  2: 'warning',
  warning: 'warning',
};

/** Erreurs des pages : celles que la console de Chromium affiche en rouge (non prévues). */
function watchContents(contents: WebContents): void {
  // Electron ≥ 35 : un seul objet d'évènement ; les anciennes versions passaient (niveau, message, ligne, source)
  contents.on('console-message', (e: ConsoleEvent, ...legacy: unknown[]) => {
    const level = CONSOLE_LEVELS[String(e && e.level !== undefined ? e.level : legacy[0])];
    if (level !== 'error') return;
    const message = e && e.message !== undefined ? e.message : legacy[1];
    const line = e && e.lineNumber !== undefined ? e.lineNumber : legacy[2];
    const source = e && e.sourceId !== undefined ? e.sourceId : legacy[3];
    const where = source ? ` (${String(source).replace(/^.*[\\/]/, '')}:${line})` : '';
    error('window', `${String(message).slice(0, 4000)}${where} — ${contents.getURL().slice(0, 200)}`);
  });
  contents.on('preload-error', (_e, preloadPath, failure) => {
    error('window', `preload ${path.basename(preloadPath)} —`, failure);
  });
  contents.on('did-fail-load', (_e, code, description, url, mainFrame) => {
    // -3 : navigation interrompue (lien suivi avant la fin du chargement), sans gravité
    if (code === -3 || !mainFrame) return;
    warn('window', `load failed (${code} ${description}) — ${String(url).slice(0, 200)}`);
  });
}

/** Branche la capture des erreurs non prévues ; à appeler une fois, au démarrage. */
export function capture(): void {
  process.on('uncaughtException', (failure) => unexpected('main', failure));
  process.on('unhandledRejection', (reason) => unexpected('main', reason));
  app.on('render-process-gone', (_e, contents, details) => {
    if (details.reason === 'clean-exit') return;
    let url = '';
    try {
      url = contents.getURL().slice(0, 200);
    } catch {
      /* fenêtre déjà détruite */
    }
    error('window', `window process gone (${details.reason}, code ${details.exitCode}) — ${url}`);
  });
  app.on('child-process-gone', (_e, details) => {
    if (details.reason === 'clean-exit') return;
    warn('process', `${details.type} process gone (${details.reason}, code ${details.exitCode})`);
  });
  app.on('web-contents-created', (_e, contents) => watchContents(contents));
}

/* -- Signaler un problème ------------------------------------------------------------- */

/**
 * Prépare un signalement : une boîte explique ce qui sera envoyé (version, système, et,
 * si la case reste cochée, la fin du journal sans jetons ni clés), puis le navigateur
 * ouvre l'issue préremplie du dépôt public, à relire et valider sur GitHub.
 */
export async function reportProblem(parent?: BrowserWindow | null): Promise<boolean> {
  const box: MessageBoxOptions = {
    type: 'info',
    title: t('m.signaler.titre'),
    message: t('m.signaler.message'),
    detail: t('m.signaler.detail'),
    checkboxLabel: t('m.signaler.joindre'),
    checkboxChecked: true,
    buttons: [t('m.signaler.ouvrir'), t('m.signaler.annuler')],
    defaultId: 0,
    cancelId: 1,
    noLink: true,
  };
  const w = parentWindow(parent);
  const { response, checkboxChecked } = w ? await dialog.showMessageBox(w, box) : await dialog.showMessageBox(box);
  if (response !== 0) return false;
  const url = issueUrl(REPORT_REPO, {
    version: `${app.getVersion()}${app.isPackaged ? '' : ' (development)'}`,
    system: systemName(),
    logLines: checkboxChecked ? tail(REPORT_LOG_LINES) : [],
  });
  info('report', 'report page opened in the browser');
  await shell.openExternal(url);
  return true;
}
