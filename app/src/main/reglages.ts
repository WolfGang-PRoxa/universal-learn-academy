/* Paramètres de l'application installée, dans <userData>/parametres.json
   (%APPDATA%\Universal Learn Academy sous Windows, ~/.config/Universal Learn
   Academy sous Linux ; repris de %APPDATA%\Studies à la première ouverture).

   Les clés manquantes reprennent leur valeur par défaut. Les clés d'API (Anthropic,
   OpenAI, Gemini) y sont rangées chiffrées par le système (safeStorage, voir
   claude.ts et ia.ts) et ne sont jamais envoyées à l'interface des paramètres. */

import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

import type { Reglages, ReglagesPublics } from '../shared/api';

export const DEFAUT: Reglages = {
  // Mises à jour de l'application (2.14.1, comme IMP et Lantern) : recherche au démarrage,
  // au réveil du PC et toutes les intervalMinutes (30, 60, 180, 360, 720 ou 1440),
  // téléchargement, installation à la fermeture, nouveautés montrées une fois après une
  // mise à jour. lastCheck : dernière recherche { at, state, version?, message? } ;
  // lastVersion : version lancée la dernière fois (pour les nouveautés). Remplace
  // « miseAJourAuto » (jusqu'à 2.14.0), repris dans lire().
  updates: {
    autoCheck: true,
    intervalMinutes: 60,
    autoDownload: true,
    installOnQuit: true,
    showNotes: true,
    lastCheck: null,
    lastVersion: null,
  },
  // Fenêtre au lancement : « agrandie » (par défaut) ou « personnalisee » (bornes)
  fenetre: { mode: 'agrandie', bornes: { x: 120, y: 80, width: 1400, height: 900 } },
  // Échelle de l'interface, en % : 0 pour « Automatique » (100 %, la page s'adapte
  // seule à la largeur de la fenêtre), sinon de 50 à 200 par pas de 10
  // infobulle : délai d'apparition des infobulles des pages, en ms (0 à 2500, pas de 100)
  // theme (2.14.0) : « system » (selon Windows), « light » ou « dark », pour toutes les fenêtres
  // scroll (2.14.1) : défilement « off » (désactivé), « default » (celui de Chromium) ou
  // « smooth » (fluide, amorti à la molette), dans toutes les pages (smooth-scroll.ts)
  affichage: { echelle: 0, infobulle: 0, theme: 'system', scroll: 'default' },
  // Fermer la fenêtre la cache et garde l'application en arrière-plan (icône de la
  // zone de notification, comme Modding Manager) ; bulle d'explication déjà montrée ?
  arrierePlan: { fermeture: true, bulleMontree: false },
  // Dossier des données (catalogue explore/ et espaces des profils) : vide pour le
  // dossier local de l'application (donnees.ts) ; un dépôt git d'ula (mode de
  // l'auteur du catalogue) est reconnu. deplacement : dossier où déplacer les
  // données au prochain démarrage (bouton « Déplacer… »), vide sinon
  donnees: { dossier: '', deplacement: '' },
  // Ancien réglage (versions 1.x, « Studies ») : repris s'il désignait un dossier
  cours: { mode: 'integre', dossier: '' },
  // Connexion à Claude : « compte » (Claude Code, connecté par l'utilisateur) ou
  // « cle » (clé d'API personnelle, chiffrée : « enc:… »)
  claude: { mode: 'compte', cle: '' },
  // Connexion à ChatGPT (Codex CLI) et à Gemini (Gemini CLI), même principe (ia.ts)
  codex: { mode: 'compte', cle: '' },
  gemini: { mode: 'compte', cle: '' },
  // Jeton d'administration du service de soumission (chiffré : « enc:… »), seulement
  // dans l'installation de l'administrateur du catalogue (admin-soumissions.ts)
  // intervalle : minutes entre deux vérifications automatiques ; vues : soumissions déjà
  // signalées par une notification
  admin: { jeton: '', intervalle: 30, vues: [] },
  // Synchronisation automatique du dossier des données quand c'est un dépôt Git suivi
  // (synchro.ts) : null tant que l'utilisateur n'a pas répondu à la proposition
  synchro: { auto: null },
  // Dossiers où l'utilisateur a demandé un raccourci, en plus du Bureau et du menu
  raccourcis: { dossiers: [] },
  // Langue de l'application (« fr », « en ») : null tant qu'elle n'est pas choisie
  // (la fenêtre de choix s'ouvre alors au démarrage, voir choix-langue.ts)
  langue: null,
};

export function fichier(): string {
  return path.join(app.getPath('userData'), 'parametres.json');
}

function copie<T>(x: T): T {
  return JSON.parse(JSON.stringify(x));
}

function estObjet(x: unknown): x is Record<string, unknown> {
  return Boolean(x) && typeof x === 'object' && !Array.isArray(x);
}

// Fusion récursive : les objets se complètent, le reste remplace
export function fusion<T>(base: T, ajout: unknown): T {
  const r = copie(base) as Record<string, unknown>;
  if (!estObjet(ajout)) return r as T;
  for (const [cle, valeur] of Object.entries(ajout)) {
    if (estObjet(valeur) && estObjet(r[cle])) r[cle] = fusion(r[cle], valeur);
    else if (valeur !== undefined) r[cle] = copie(valeur);
  }
  return r as T;
}

export function lire(): Reglages {
  let brut: unknown = null;
  try {
    brut = JSON.parse(fs.readFileSync(fichier(), 'utf8'));
  } catch {
    /* absent ou illisible */
  }
  const r = fusion(DEFAUT, brut) as Reglages & { miseAJourAuto?: boolean };
  // Ancienne case « Rechercher et installer automatiquement » décochée : toutes les
  // options automatiques restent désactivées (la clé disparaît à la prochaine écriture)
  if (estObjet(brut) && !estObjet(brut.updates) && brut.miseAJourAuto === false)
    Object.assign(r.updates, { autoCheck: false, autoDownload: false, installOnQuit: false, showNotes: false });
  delete r.miseAJourAuto;
  return r;
}

/** Écriture atomique : fichier temporaire puis renommage. */
export function ecrire(reglages: Reglages): Reglages {
  const f = fichier();
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const temporaire = f + '.' + process.pid + '.tmp';
  fs.writeFileSync(temporaire, JSON.stringify(reglages, null, 2), 'utf8');
  fs.renameSync(temporaire, f);
  return reglages;
}

/** Modification partielle : les objets se complètent (fusion), le reste remplace. */
export function modifier(partiel: unknown): Reglages {
  return ecrire(fusion(lire(), partiel));
}

/** Réglages sans la clé chiffrée, pour l'interface. */
export function publics(reglages: Reglages = lire()): ReglagesPublics {
  const r = copie(reglages);
  const connexion = (c: Reglages['claude']) => ({ mode: c.mode, cleEnregistree: Boolean(c.cle) });
  return { ...r, claude: connexion(r.claude), codex: connexion(r.codex), gemini: connexion(r.gemini) };
}
