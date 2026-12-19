/* Connexion à Claude.

   Ce que permet Anthropic (documentation de Claude Code, « Legal and compliance »
   et « Agent SDK overview », relue le 12 novembre 2026) : une application tierce
   ne peut pas proposer la connexion avec un compte claude.ai, ni recueillir ou
   stocker les identifiants ou jetons de session d'un compte. Elle peut en revanche :
   - utiliser une clé d'API personnelle de l'utilisateur (facturée à son compte) ;
   - laisser l'utilisateur se connecter lui-même à Claude Code, non modifié, avec
     son propre abonnement, par le parcours de connexion d'Anthropic.

   Universal Learn Academy propose donc deux modes, au choix dans les paramètres :
   - « compte » : Claude Code installé sur le poste, connecté par l'utilisateur.
     Le bouton « Se connecter » ouvre un terminal sur `claude auth login` : la
     connexion se fait chez Anthropic, l'application ne voit jamais les identifiants ;
   - « cle » : clé d'API Anthropic, chiffrée par le système (safeStorage : DPAPI
     sous Windows, trousseau sous Linux), jamais renvoyée à l'interface. Elle est
     transmise à Claude Code par la variable ANTHROPIC_API_KEY du serveur local.

   Dans les deux cas, les quiz font appel à Claude Code (`claude -p`, voir
   _outils/quiz/serveur/lib/claude.ts) : il doit être installé. */

import { safeStorage, shell } from 'electron';
import { execFile, spawn } from 'node:child_process';
import type { ExecFileOptions } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { t } from './i18n';
import * as reglages from './reglages';
import type { CompteClaude, ResultatCle, StatutClaude, TestCle } from '../shared/api';

interface Execution {
  status: number;
  stdout: string;
  stderr: string;
}

export interface ClaudeCode {
  executable: string;
  version: string;
}

const WINDOWS = process.platform === 'win32';
const URL_INSTALLATION = 'https://code.claude.com/docs/en/setup';
const URL_CLES = 'https://platform.claude.com/settings/keys';

/* -- Claude Code ------------------------------------------------------------ */

function comparerVersions(a: string, b: string): number {
  const va = (String(a).match(/\d+/g) || []).map(Number),
    vb = (String(b).match(/\d+/g) || []).map(Number);
  for (let i = 0; i < Math.max(va.length, vb.length); i++)
    if ((va[i] ?? 0) !== (vb[i] ?? 0)) return (va[i] ?? 0) - (vb[i] ?? 0);
  return 0;
}

// Chemin choisi dans les réglages de l'outil de quiz (portail), s'il y en a un
function cheminConfigure(racine: string): string {
  try {
    const r = JSON.parse(fs.readFileSync(path.join(racine, 'quiz', 'reglages.json'), 'utf8')) as {
      claude: { executable?: string };
    };
    return r.claude.executable || '';
  } catch {
    return '';
  }
}

function candidats(racine: string | null | undefined): string[] {
  const liste: string[] = [];
  const nom = WINDOWS ? 'claude.exe' : 'claude';
  const configure = racine ? cheminConfigure(racine) : '';
  if (configure) liste.push(configure);
  for (const d of (process.env.PATH || '').split(path.delimiter)) if (d) liste.push(path.join(d, nom));
  const maison = os.homedir();
  liste.push(path.join(maison, '.local', 'bin', nom), path.join(maison, '.claude', 'local', nom));
  for (const r of ['.vscode', '.vscode-insiders', '.cursor', '.windsurf']) {
    let dossiers: string[];
    try {
      dossiers = fs
        .readdirSync(path.join(maison, r, 'extensions'))
        .filter((d) => d.startsWith('anthropic.claude-code-'));
    } catch {
      continue;
    }
    dossiers.sort(comparerVersions).reverse();
    for (const d of dossiers) liste.push(path.join(maison, r, 'extensions', d, 'resources', 'native-binary', nom));
  }
  return [...new Set(liste)];
}

// Aucun appel bloquant ici : ces fonctions tournent dans le processus principal, qui
// achemine aussi la molette et le clavier vers les fenêtres ; un spawnSync de quelques
// secondes y gelait le défilement de toutes les pages (corrigé en 2.4.0).
function executer(fichier: string, args: string[], options: ExecFileOptions = {}): Promise<Execution> {
  return new Promise((resolve) => {
    execFile(
      fichier,
      args,
      { encoding: 'utf8', windowsHide: true, timeout: 20000, ...options },
      (err, stdout, stderr) => {
        resolve({
          status: err ? (typeof err.code === 'number' ? err.code : 1) : 0,
          stdout: String(stdout || ''),
          stderr: String(stderr || ''),
        });
      },
    );
  });
}

async function existe(f: string): Promise<boolean> {
  try {
    await fs.promises.access(f);
    return true;
  } catch {
    return false;
  }
}

// Dernière recherche, gardée une minute pour connecter et déconnecter ; l'état
// affiché dans les paramètres refait toujours la recherche
const CACHE_MS = 60000;
let cache: { racine: string | null | undefined; a: number; code: ClaudeCode | null } | null = null;

/** { executable, version } de la version la plus récente trouvée, ou null. */
export async function trouver(
  racine: string | null | undefined,
  { forcer = false }: { forcer?: boolean } = {},
): Promise<ClaudeCode | null> {
  if (!forcer && cache && cache.racine === racine && Date.now() - cache.a < CACHE_MS) return cache.code;
  const presents: string[] = [];
  for (const c of candidats(racine)) if (c && (await existe(c))) presents.push(c);
  const reponses = await Promise.all(presents.map((c) => executer(c, ['--version']).then((r) => ({ c, r }))));
  let meilleur: ClaudeCode | null = null;
  for (const { c, r } of reponses) {
    if (r.status !== 0 || !/Claude Code/i.test(r.stdout)) continue;
    const version = r.stdout.trim().split(/\s+/)[0] ?? '';
    if (!meilleur || comparerVersions(version, meilleur.version) > 0) meilleur = { executable: c, version };
  }
  cache = { racine, a: Date.now(), code: meilleur };
  return meilleur;
}

/** Compte connecté dans Claude Code (`claude auth status`), sans aucun secret. */
async function compte(executable: string): Promise<CompteClaude> {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.ANTHROPIC_API_KEY; // l'état du compte, pas celui de la clé
  const r = await executer(executable, ['auth', 'status'], { env });
  try {
    const d = JSON.parse(r.stdout) as {
      loggedIn?: boolean;
      authMethod?: string;
      email?: string;
      subscriptionType?: string;
    };
    return {
      connecte: Boolean(d.loggedIn),
      methode: d.authMethod || null,
      email: d.email || null,
      abonnement: d.subscriptionType || null,
    };
  } catch {
    return { connecte: false, erreur: (r.stderr || r.stdout || '').trim().slice(0, 300) || null };
  }
}

/* -- Clé d'API --------------------------------------------------------------- */

export function chiffrementDisponible(): boolean {
  if (!safeStorage.isEncryptionAvailable()) return false;
  // Sous Linux sans trousseau, Electron se rabat sur un chiffrement en clair : refusé
  if (process.platform === 'linux' && safeStorage.getSelectedStorageBackend() === 'basic_text') return false;
  return true;
}

function cle(): string {
  const enregistree = reglages.lire().claude.cle;
  if (!enregistree || !enregistree.startsWith('enc:')) return '';
  try {
    return safeStorage.decryptString(Buffer.from(enregistree.slice(4), 'base64'));
  } catch {
    return '';
  }
}

async function testerCle(valeur: string): Promise<TestCle> {
  try {
    const r = await fetch('https://api.anthropic.com/v1/models?limit=1', {
      headers: { 'x-api-key': valeur, 'anthropic-version': '2023-06-01' },
      signal: AbortSignal.timeout(15000),
    });
    if (r.ok) return { valide: true };
    if (r.status === 401 || r.status === 403) return { valide: false, message: t('c.cleRefusee') };
    return { valide: null, message: t('c.verificationStatut', { statut: r.status }) };
  } catch {
    return { valide: null, message: t('c.verificationReseau') };
  }
}

export async function enregistrerCle(valeur: unknown): Promise<ResultatCle> {
  const texte = String(valeur || '').trim();
  if (!texte) {
    reglages.modifier({ claude: { cle: '' } });
    return { ok: true, supprimee: true };
  }
  if (!/^sk-ant-[\w-]{20,}$/.test(texte)) throw new Error(t('c.pasUneCle'));
  if (!chiffrementDisponible()) throw new Error(t('c.sansTrousseau'));
  const test = await testerCle(texte);
  if (test.valide === false) throw new Error(test.message ?? '');
  reglages.modifier({ claude: { cle: 'enc:' + safeStorage.encryptString(texte).toString('base64') } });
  return { ok: true, avertissement: test.valide === null ? (test.message ?? null) : null };
}

/* -- État et actions ----------------------------------------------------------- */

export async function statut(racine: string | null | undefined): Promise<StatutClaude> {
  const r = reglages.lire().claude;
  const code = await trouver(racine, { forcer: true });
  return {
    mode: r.mode,
    claudeCode: code ? { executable: code.executable, version: code.version } : null,
    compte: code ? await compte(code.executable) : null,
    cleEnregistree: Boolean(r.cle),
    cleLisible: Boolean(r.cle) && Boolean(cle()),
    chiffrementDisponible: chiffrementDisponible(),
    // Clé appliquée au serveur en cours (elle ne change qu'au redémarrage)
    cleActive: Boolean(process.env.ANTHROPIC_API_KEY) && process.env.STUDIES_CLE_APPLIQUEE === '1',
    liens: { installation: URL_INSTALLATION, cles: URL_CLES },
  };
}

/** Ouvre un terminal sur `claude auth login` : la connexion se fait chez Anthropic. */
export async function connecter(racine: string | null | undefined): Promise<{ ok: true }> {
  const code = await trouver(racine);
  if (!code) throw new Error(t('c.absent'));
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.ANTHROPIC_API_KEY;
  delete env.ELECTRON_RUN_AS_NODE;
  if (WINDOWS) {
    // Ligne de commande écrite telle quelle : cmd /k retire la paire de guillemets extérieure
    spawn('cmd.exe', ['/d /c start "ULA - connexion à Claude" cmd.exe /k ""' + code.executable + '" auth login"'], {
      env,
      detached: true,
      stdio: 'ignore',
      windowsVerbatimArguments: true,
      windowsHide: false,
    }).unref();
    return { ok: true };
  }
  const commande = "'" + code.executable.replace(/'/g, "'\\''") + "' auth login; echo; read -p 'Entrée pour fermer…' x";
  const terminaux: [string, string[]][] = [
    ['x-terminal-emulator', ['-e', 'bash', '-c', commande]],
    ['gnome-terminal', ['--', 'bash', '-c', commande]],
    ['konsole', ['-e', 'bash', '-c', commande]],
    ['xfce4-terminal', ['-x', 'bash', '-c', commande]],
    ['xterm', ['-e', 'bash', '-c', commande]],
  ];
  for (const [terminal, args] of terminaux) {
    if ((await executer('sh', ['-c', 'command -v ' + terminal], { timeout: 5000 })).status === 0) {
      spawn(terminal, args, { env, detached: true, stdio: 'ignore' }).unref();
      return { ok: true };
    }
  }
  throw new Error(t('c.sansTerminal'));
}

export async function deconnecter(racine: string | null | undefined): Promise<{ ok: true }> {
  const code = await trouver(racine);
  if (!code) throw new Error(t('c.absent'));
  const r = await executer(code.executable, ['auth', 'logout']);
  if (r.status !== 0) throw new Error((r.stderr || r.stdout || t('c.deconnexionEchec')).trim().slice(0, 300));
  return { ok: true };
}

/** À appeler avant de démarrer le serveur : la clé passe par l'environnement. */
export function appliquer(): boolean {
  const r = reglages.lire().claude;
  if (r.mode !== 'cle') return false;
  const valeur = cle();
  if (!valeur) return false;
  process.env.ANTHROPIC_API_KEY = valeur;
  process.env.STUDIES_CLE_APPLIQUEE = '1';
  return true;
}

export function ouvrirLien(nom: string): void {
  const liens: Record<string, string> = { installation: URL_INSTALLATION, cles: URL_CLES };
  const url = liens[nom];
  if (url) void shell.openExternal(url);
}
