// Fichier généré depuis reglages.ts par app/scripts/outils-ts.mjs (npm run outils-ts) :
// modifier le .ts, jamais ce fichier.
'use strict';
/* Réglages de l'outil, dans _outils/quiz/reglages.json : assistant IA utilisé
   (Claude Code, Codex CLI pour ChatGPT, ou Gemini CLI), modèle et effort de Claude
   pour chaque usage, chemin de chaque outil, modèle de Codex et de Gemini, port du
   serveur. Le fichier est
   créé avec les valeurs par défaut s'il n'existe pas ; les clés manquantes
   reprennent leur valeur par défaut. */

const fs = require('fs');
const path = require('path');
const chemins = require('./chemins');
const { QUIZ } = chemins;

const FICHIER = path.join(QUIZ, 'reglages.json');

// Les quatre endroits où l'outil fait appel à Claude
const USAGES = {
  aide: {
    libelle: 'Aide pendant le quiz',
    description: 'Conversation ouverte depuis une question, ou question libre sur le cours.',
  },
  correction: {
    libelle: 'Correction des questions ouvertes',
    description: 'Note (0, ½ ou 1) et commentaire sur une réponse rédigée.',
  },
  evaluation: {
    libelle: 'Évaluation détaillée',
    description: "Bilan complet d'une tentative et conseils de révision.",
  },
  generation: {
    libelle: 'Génération de quiz',
    description: "Écriture d'un nouveau quiz par Claude Code (plusieurs minutes).",
  },
};

// Modèles proposés dans l'interface ; « autre » permet d'en saisir un librement
const MODELES = [
  { id: 'sonnet', libelle: 'Sonnet (dernière version)' },
  { id: 'opus', libelle: 'Opus (dernière version)' },
  { id: 'haiku', libelle: 'Haiku (rapide, économe)' },
  { id: 'fable', libelle: 'Fable (demande des crédits en plus de Pro)' },
  { id: '', libelle: 'Modèle par défaut du compte' },
];
const EFFORTS = ['', 'low', 'medium', 'high', 'xhigh', 'max'];
// Assistants possibles : l'outil en ligne de commande lancé pour chaque demande
const FOURNISSEURS = ['claude', 'codex', 'gemini'];
const MODELE_VALIDE = /^[A-Za-z0-9.\-_[\]]*$/;

const DEFAUT = {
  port: 5178,
  fournisseur: 'claude',
  // IA préférées, dans l'ordre d'essai : la première disponible répond, les suivantes
  // prennent le relais si elle ne répond pas (lib/claude.js). « fournisseur » est
  // toujours la première de la liste.
  ordre: ['claude', 'codex', 'gemini'],
  claude: { executable: '' },
  // Modèle vide : celui du compte (réglage par défaut de Codex ou de Gemini)
  codex: { executable: '', modele: '' },
  gemini: { executable: '', modele: '' },
  usages: {
    aide: { modele: 'sonnet', effort: 'medium' },
    correction: { modele: 'sonnet', effort: 'low' },
    evaluation: { modele: 'sonnet', effort: 'high' },
    generation: { modele: 'opus', effort: 'high' },
  },
};

function copie(x) {
  return JSON.parse(JSON.stringify(x));
}

function fusion(base, ajout) {
  const r = copie(base);
  if (!ajout || typeof ajout !== 'object') return r;
  const port = ajout.port;
  if (Number.isInteger(port) && port > 1023 && port < 65536) r.port = port;
  if (ajout.claude && typeof ajout.claude.executable === 'string') r.claude.executable = ajout.claude.executable.trim();
  if (Array.isArray(ajout.ordre)) {
    const vus = ajout.ordre.filter((f, i, l) => FOURNISSEURS.includes(f) && l.indexOf(f) === i);
    r.ordre = vus.concat(FOURNISSEURS.filter((f) => !vus.includes(f)));
    r.fournisseur = r.ordre[0];
  } else if (FOURNISSEURS.includes(ajout.fournisseur) && !ajout.ordre) {
    // Ancien réglage (une seule IA) ou choix fait dans un menu : elle passe en tête
    const fournisseur = ajout.fournisseur;
    r.fournisseur = fournisseur;
    r.ordre = [fournisseur].concat(r.ordre.filter((f) => f !== fournisseur));
  }
  for (const f of ['codex', 'gemini']) {
    const a = ajout[f];
    if (!a || typeof a !== 'object') continue;
    if (typeof a.executable === 'string') r[f].executable = a.executable.trim();
    if (typeof a.modele === 'string' && MODELE_VALIDE.test(a.modele.trim())) r[f].modele = a.modele.trim();
  }
  for (const u of Object.keys(USAGES)) {
    const a = ajout.usages && ajout.usages[u];
    if (!a) continue;
    if (typeof a.modele === 'string' && MODELE_VALIDE.test(a.modele)) r.usages[u].modele = a.modele;
    if (EFFORTS.includes(a.effort)) r.usages[u].effort = a.effort;
  }
  return r;
}

function lire() {
  let brut = null;
  try {
    brut = JSON.parse(fs.readFileSync(FICHIER, 'utf8'));
  } catch (e) {
    /* absent ou illisible */
  }
  const r = fusion(DEFAUT, brut);
  if (!brut) ecrire(r);
  return r;
}

function ecrire(reglages) {
  fs.writeFileSync(FICHIER, JSON.stringify(reglages, null, 2) + '\n', 'utf8');
}

// Applique une modification partielle venue de l'interface
function modifier(ajout) {
  const r = fusion(lire(), ajout);
  ecrire(r);
  return r;
}

module.exports = { USAGES, MODELES, EFFORTS, FOURNISSEURS, DEFAUT, fusion, lire, modifier, FICHIER };
