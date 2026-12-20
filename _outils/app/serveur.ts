/* Le serveur local vu par l'application : le même programme que lancer.bat,
   sur la racine des données (ULA_RACINE si l'hôte l'a posée, sinon le dossier
   qui contient _outils),
   dans un processus à part pour que les lectures sur Google Drive ne figent pas
   la fenêtre. Il tourne avec le Node embarqué dans Electron
   (ELECTRON_RUN_AS_NODE) : process.execPath y reste un Node utilisable, et
   executer.js n'a rien à savoir de l'application. Si un serveur tourne déjà
   (lancer.bat), on s'y raccorde sans y toucher. */

import childProcess = require('child_process');
import fs = require('fs');
import path = require('path');
import chemins = require('../quiz/serveur/lib/chemins');
import reglages = require('../quiz/serveur/lib/reglages');
import textes = require('./textes');

const { fork } = childProcess;
const { RACINE, QUIZ, dossierLocal } = chemins;
const { t } = textes;

/** Une génération de quiz suivie par le serveur (GET api/taches). */
interface Tache {
  id: string;
  etat: string;
  [cle: string]: unknown;
}

interface Rappels {
  /** Chaque ligne écrite par le serveur. */
  journal: (ligne: string) => void;
  /** Le serveur s'est arrêté seul, après avoir démarré. */
  surArret: (code: number | null) => void;
}

const JOURNAL = path.join(dossierLocal('app'), 'serveur.log');
const ATTENTE_MAX = 6 * 60 * 1000; // le premier lancement installe PGlite
const PERIODE_TACHES = 10000;

let port: number | null = null;
let enfant: childProcess.ChildProcess | null = null;
let pret = false;
let arretDemande = false;
let surveillance: NodeJS.Timeout | null = null;

function adresse(): string {
  return 'http://127.0.0.1:' + port + '/';
}

// true si le serveur de ce port est celui de notre racine ; une erreur si le port est
// pris par le serveur d'un autre dossier de données (lancer.bat d'un autre dossier)
async function repond(): Promise<boolean> {
  let d: { app?: string; racine?: string };
  try {
    const r = await fetch(adresse() + 'api/ping', { signal: AbortSignal.timeout(1500) });
    d = (await r.json()) as typeof d;
  } catch (e) {
    return false;
  }
  if (d.app !== 'studies-quiz') return false;
  const meme = (a: string, b: string) => path.resolve(a || '').toLowerCase() === path.resolve(b || '').toLowerCase();
  if (d.racine && !meme(d.racine, RACINE)) {
    throw new Error(t('serveur.portPris', { port, racine: d.racine }));
  }
  return true;
}

function lancer(journal: Rappels['journal'], surArret: Rappels['surArret']): void {
  const trace = fs.createWriteStream(JOURNAL);
  const lance = fork(path.join(QUIZ, 'serveur', 'serveur.js'), ['--port', String(port)], {
    cwd: RACINE,
    silent: true,
    windowsHide: true,
    env: Object.assign({}, process.env, { ELECTRON_RUN_AS_NODE: '1' }),
  });
  enfant = lance;
  const lire = (morceau: string) => {
    trace.write(morceau);
    for (const l of morceau.split('\n')) if (l.trim()) journal(l.trim());
  };
  lance.stdout!.setEncoding('utf8').on('data', lire);
  lance.stderr!.setEncoding('utf8').on('data', (morceau: string) => {
    lire(morceau);
    // Erreurs du serveur : aussi dans le journal de l'application installée (2.14.0)
    const hote = global.studiesHote;
    if (hote && hote.log)
      for (const l of morceau.split('\n')) if (l.trim()) hote.log.warn('server', l.trim().slice(0, 2000));
  });
  lance.on('exit', (code) => {
    const hote = global.studiesHote;
    if (hote && hote.log && code) hote.log.warn('server', `local server exited (code ${code})`);
    const enService = pret;
    enfant = null;
    pret = false;
    if (enService && !arretDemande) surArret(code);
  });
}

// Démarre le serveur (ou se raccorde à celui qui tourne) et renvoie son adresse ;
// null si l'application se ferme entre-temps
async function demarrer({ journal, surArret }: Rappels): Promise<string | null> {
  port = reglages.lire().port;
  if (await repond()) return adresse();
  lancer(journal, surArret);
  const limite = Date.now() + ATTENTE_MAX;
  while (Date.now() < limite) {
    if (arretDemande) return null;
    if (!enfant) throw new Error(t('serveur.arreteDemarrage'));
    if (await repond()) {
      pret = true;
      return adresse();
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(t('serveur.muet'));
}

function arreter(): Promise<void> {
  arretDemande = true;
  if (surveillance) clearInterval(surveillance);
  return new Promise<void>((resolve) => {
    if (!enfant) return resolve();
    const lance = enfant;
    lance.once('exit', resolve);
    lance.send('arreter');
    setTimeout(() => {
      lance.kill();
      resolve();
    }, 3000);
  });
}

async function taches(): Promise<Tache[]> {
  const r = await fetch(adresse() + 'api/taches', { signal: AbortSignal.timeout(3000) });
  return ((await r.json()) as { taches: Tache[] }).taches;
}

// Générations en cours que la fermeture de l'application arrêterait
async function tachesMenacees(): Promise<number> {
  if (!enfant) return 0;
  try {
    return (await taches()).filter((t) => t.etat === 'en_cours').length;
  } catch (e) {
    return 0;
  }
}

// Appelle surFin pour chaque tâche qui se termine à partir de maintenant
function surveillerTaches(surFin: (tache: Tache) => void): void {
  if (surveillance) return;
  const vues = new Set<string>();
  let premier = true;
  const verifier = async () => {
    let liste: Tache[];
    try {
      liste = await taches();
    } catch (e) {
      return;
    }
    for (const t of liste) {
      if (t.etat === 'en_cours' || vues.has(t.id)) continue;
      vues.add(t.id);
      if (!premier) surFin(t);
    }
    premier = false;
  };
  void verifier();
  surveillance = setInterval(verifier, PERIODE_TACHES);
}

export = { JOURNAL, adresse, demarrer, arreter, tachesMenacees, surveillerTaches };
