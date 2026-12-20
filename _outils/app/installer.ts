#!/usr/bin/env node
/* Installe l'application de développement « ULA (dev) », puis la lance (appelé par lancer-app.bat et
   lancer-app.sh).

   Electron pèse plus de 300 Mo : il va dans le dossier local de l'outil
   (%LOCALAPPDATA%\studies-quiz\app), hors de Google Drive, comme PGlite. Seule
   l'amorce (amorce/) entre dans l'exécutable ; le programme reste dans le dépôt.
   On ne réinstalle donc que si les versions de package.json changent, ou avec
   --reinstaller. */

import fs = require('fs');
import path = require('path');
import childProcess = require('child_process');
import url = require('url');
import chemins = require('../quiz/serveur/lib/chemins');
import paquet = require('./package.json');

const { spawn, spawnSync } = childProcess;
const { pathToFileURL } = url;
const { RACINE, dossierLocal } = chemins;

/** @electron/packager, installé à la demande dans le dossier local (pas une dépendance du dépôt). */
type Packager = (options: Record<string, unknown>) => Promise<string[]>;

const WINDOWS = process.platform === 'win32';
const DOSSIER = dossierLocal('app');
const NAME = 'ULA (dev)';
const SORTIE = path.join(DOSSIER, NAME + '-' + process.platform + '-' + process.arch);
const EXECUTABLE = path.join(SORTIE, WINDOWS ? NAME + '.exe' : NAME);
// Jusqu'à la version 1.0.0 de ce programme, la copie s'appelait « Studies » (ancien nom d'ULA)
const LEGACY_OUTPUT = path.join(DOSSIER, 'Studies-' + process.platform + '-' + process.arch);
const NOUVELLE = path.join(DOSSIER, 'nouvelle');
const INSTALLATION = path.join(DOSSIER, 'installation.json');
const VERSIONS = { app: paquet.version, electron: paquet.dependancesLocales.electron };

function aJour(): boolean {
  try {
    const v = JSON.parse(fs.readFileSync(INSTALLATION, 'utf8')) as Partial<typeof VERSIONS>;
    return v.app === VERSIONS.app && v.electron === VERSIONS.electron && fs.existsSync(EXECUTABLE);
  } catch (e) {
    return false;
  }
}

async function installer(): Promise<void> {
  console.log(
    "Installation de l'application " + NAME + ' dans ' + DOSSIER + ' (Electron, environ 100 Mo à télécharger)…',
  );
  const pkg = path.join(DOSSIER, 'package.json');
  if (!fs.existsSync(pkg))
    fs.writeFileSync(pkg, JSON.stringify({ name: 'studies-app-dependances', private: true }, null, 2));
  const outil = '@electron/packager@' + paquet.dependancesLocales['@electron/packager'];
  const r = spawnSync('npm install ' + outil + ' --no-audit --no-fund', {
    cwd: DOSSIER,
    stdio: 'inherit',
    shell: true,
    windowsHide: true,
  });
  if (r.status !== 0) throw new Error('npm install a échoué.');

  const { packager } = (await import(
    pathToFileURL(path.join(DOSSIER, 'node_modules', '@electron', 'packager', 'dist', 'index.js')).href
  )) as { packager: Packager };
  fs.rmSync(NOUVELLE, { recursive: true, force: true });
  await packager({
    dir: path.join(__dirname, 'amorce'),
    out: NOUVELLE,
    name: NAME,
    appVersion: VERSIONS.app,
    electronVersion: VERSIONS.electron,
    platform: process.platform,
    arch: process.arch,
    icon: path.join(__dirname, 'assets', 'icone.ico'),
    // Sources TypeScript de l'amorce : seul main.js entre dans l'exécutable
    ignore: [/\.ts$/],
    prune: false,
    asar: false,
    quiet: true,
    win32metadata: { CompanyName: 'WolfGang-PRoxa', FileDescription: NAME, ProductName: NAME },
  });
  remplacer();
  removeLegacyCopy();
  fs.writeFileSync(INSTALLATION, JSON.stringify(VERSIONS, null, 2));
}

// L'ancienne version ne part qu'une fois la nouvelle prête. Windows refuse de
// renommer le dossier d'un programme ouvert : on s'arrête alors sans rien abîmer.
function remplacer(): void {
  const ancienne = SORTIE + '.ancienne';
  fs.rmSync(ancienne, { recursive: true, force: true });
  if (fs.existsSync(SORTIE)) {
    try {
      fs.renameSync(SORTIE, ancienne);
    } catch (e) {
      fs.rmSync(NOUVELLE, { recursive: true, force: true });
      throw new Error(NAME + ' est ouvert : le fermer, puis relancer.', { cause: e });
    }
  }
  fs.renameSync(path.join(NOUVELLE, path.basename(SORTIE)), SORTIE);
  fs.rmSync(NOUVELLE, { recursive: true, force: true });
  fs.rmSync(ancienne, { recursive: true, force: true });
}

// L'ancienne copie « Studies » (plus de 300 Mo) part une fois la nouvelle installée.
// Ouverte, Windows refuse : elle partira à la prochaine réinstallation.
function removeLegacyCopy(): void {
  try {
    fs.rmSync(LEGACY_OUTPUT, { recursive: true, force: true });
  } catch (e) {
    console.log("L'ancienne copie Studies est encore ouverte : elle sera retirée la prochaine fois.");
  }
}

function lancer(args: string[]): void {
  fs.writeFileSync(path.join(SORTIE, 'racine.json'), JSON.stringify({ racine: RACINE }, null, 2));
  const env = Object.assign({}, process.env);
  delete env.ELECTRON_RUN_AS_NODE; // posée par un terminal de VS Code : l'exécutable se prendrait pour Node
  spawn(EXECUTABLE, args, { cwd: DOSSIER, env, detached: true, stdio: 'ignore' }).unref();
}

async function principal(): Promise<void> {
  const neuve = process.argv.includes('--reinstaller') || !aJour();
  if (neuve) await installer();
  lancer(neuve ? ['--raccourcis'] : []);
}

principal().catch((e: unknown) => {
  console.error('Installation impossible : ' + (e as Error).message);
  process.exitCode = 1;
});
