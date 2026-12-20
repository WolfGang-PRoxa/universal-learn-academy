// Outils (_outils/) en TypeScript (phase B de la conversion, 2.16.0).
//
// Les outils sont livrés tels qu'ils sont suivis par git : l'installeur copie les fichiers
// suivis (scripts/preparer-contenu.mjs), les pages de cours lisent les scripts de la charte,
// et le programme des outils est chargé par `require` sans étape de construction. Chaque
// fichier .ts a donc, à côté de lui, son .js compilé et COMMITTÉ, qu'on ne modifie jamais
// à la main. Un dossier converti contient un tsconfig.json (qui étend _outils/tsconfig.base.json).
//
//   node scripts/outils-ts.mjs              compile les .ts en .js (npm run outils-ts)
//   node scripts/outils-ts.mjs --verifier   échoue si un .js n'est pas à jour (npm run check)
//   node scripts/outils-ts.mjs --types      vérifie les types de chaque tsconfig.json (npm run typecheck)
//
// La compilation se fait fichier par fichier (transpileModule : les types sont retirés, rien
// n'est regroupé), puis Prettier met le résultat en forme.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';
import ts from 'typescript';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const racine = path.dirname(app);
const outils = path.join(racine, '_outils');
const IGNORES = new Set(['node_modules', 'vendor', 'quiz_results', 'td_results', '.git']);

/** Les tsconfig.json des dossiers convertis, sous _outils. */
export function configurations(dossier = outils) {
  const trouves = [];
  for (const entree of fs.readdirSync(dossier, { withFileTypes: true })) {
    if (entree.isDirectory()) {
      if (!IGNORES.has(entree.name)) trouves.push(...configurations(path.join(dossier, entree.name)));
    } else if (entree.name === 'tsconfig.json') trouves.push(path.join(dossier, entree.name));
  }
  return trouves.sort();
}

function lireConfiguration(fichier) {
  const config = ts.getParsedCommandLineOfConfigFile(
    fichier,
    {},
    { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} },
  );
  if (!config) throw new Error(`Configuration illisible : ${fichier}`);
  if (config.errors.length) throw new Error(ts.formatDiagnostics(config.errors, hote));
  return config;
}

const hote = {
  getCanonicalFileName: (f) => f,
  getCurrentDirectory: () => racine,
  getNewLine: () => '\n',
};

const relatif = (f) => path.relative(racine, f).split(path.sep).join('/');

/** Les sources à compiler : les .ts (pas les déclarations .d.ts) de chaque configuration. */
function sources() {
  const liste = new Map();
  for (const fichier of configurations()) {
    const config = lireConfiguration(fichier);
    for (const source of config.fileNames) {
      if (source.endsWith('.ts') && !source.endsWith('.d.ts')) liste.set(path.resolve(source), config.options);
    }
  }
  return liste;
}

const VIDE = '//@@ligne-vide@@';

/** TypeScript ne garde pas les lignes vides : chacune devient un commentaire repère, remis en
 *  ligne vide après la compilation. Jamais dans une chaîne ou un gabarit (`…`), dont la valeur
 *  changerait ; un repère tombé dans un commentaire /* … *\/ redevient la ligne vide d'origine. */
function marquerLignesVides(texte, fichier) {
  const arbre = ts.createSourceFile(fichier, texte, ts.ScriptTarget.Latest, true);
  const litteraux = [];
  (function parcourir(noeud) {
    if (
      ts.isStringLiteral(noeud) ||
      ts.isNoSubstitutionTemplateLiteral(noeud) ||
      ts.isTemplateExpression(noeud) ||
      ts.isTaggedTemplateExpression(noeud)
    ) {
      litteraux.push([noeud.getStart(arbre), noeud.end]);
      return;
    }
    ts.forEachChild(noeud, parcourir);
  })(arbre);
  let position = 0;
  return texte
    .split('\n')
    .map((ligne) => {
      const debut = position;
      position += ligne.length + 1;
      if (ligne.trim() !== '' || litteraux.some(([a, b]) => debut > a && debut < b)) return ligne;
      return VIDE;
    })
    .join('\n');
}

/** Le dossier du fichier est-il en modules ES (« type": "module » du package.json le plus proche) ? */
function typeModule(fichier) {
  for (let d = path.dirname(fichier); ; d = path.dirname(d)) {
    const paquet = path.join(d, 'package.json');
    if (fs.existsSync(paquet)) return JSON.parse(fs.readFileSync(paquet, 'utf8')).type === 'module';
    if (path.dirname(d) === d) return false;
  }
}

/** Le fichier est-il un module (import, export) ? Sinon, un script de page. */
function estModule(texte, fichier) {
  return ts.isExternalModule(ts.createSourceFile(fichier, texte, ts.ScriptTarget.Latest));
}

/** Le .js livré pour une source .ts : types retirés, en-tête, mise en forme Prettier. */
export async function compiler(source, options, original = fs.readFileSync(source, 'utf8')) {
  const nodeModule = [ts.ModuleKind.Node16, ts.ModuleKind.Node18, ts.ModuleKind.Node20, ts.ModuleKind.NodeNext];
  // Ligne #! (programme lancé par node) : remise en tête du .js
  const [, shebang = '', texte] = /^(#![^\n]*\n)?([\s\S]*)$/.exec(original.replace(/\r\n/g, '\n'));
  // Le commentaire d'en-tête du fichier, mis de côté : TypeScript le perdrait avec la première
  // instruction quand elle disparaît à la compilation (import de types)
  // (les commentaires du début, jusqu'à la première ligne vide)
  let fin = 0;
  for (const c of ts.getLeadingCommentRanges(texte, 0) ?? []) {
    if (fin && /\n[ \t]*\n/.test(texte.slice(fin, c.pos))) break;
    fin = c.end;
  }
  const nodeNext = nodeModule.includes(options.module);
  const { outputText } = ts.transpileModule(marquerLignesVides(texte.slice(fin), source), {
    // Module Node : format CommonJS (.cts) ou ES (.mts) selon le package.json le plus proche
    fileName: nodeNext ? source.replace(/\.ts$/, typeModule(source) ? '.mts' : '.cts') : source,
    reportDiagnostics: false,
    compilerOptions: {
      ...options,
      // Fichiers CommonJS (programme des outils, serveurs) : `import x = require()` et `export =`
      // donnent `const x = require()` et `module.exports =`, `import()` reste un import ES
      noEmit: false,
      declaration: false,
      sourceMap: false,
      inlineSourceMap: false,
      removeComments: false,
    },
  });
  const js = outputText
    .split('\n')
    // Marque d'un module ES, inutile ici : les fichiers CommonJS n'exportent que par `export =`
    .filter((ligne) => ligne !== 'Object.defineProperty(exports, "__esModule", { value: true });')
    .map((ligne) => (ligne.trim() === VIDE ? '' : ligne.replace(` ${VIDE}`, '')))
    .join('\n')
    // Script de page (ni import ni export) : pas de « use strict » ajouté pour tout le fichier
    .replace(/^"use strict";\n/, (strict) => (estModule(texte, source) ? strict : ''))
    .replace(
      /^("use strict";\n)?/,
      (strict) => strict + texte.slice(0, fin) + (/^\n[ \t]*\n/.test(texte.slice(fin)) ? '\n\n' : '\n'),
    )
    // `export =` perd ses commentaires et la ligne vide qui le précède
    .replace(/\n(?=module\.exports = )/, /\n[ \t]*\nexport = /.test(texte) ? '\n\n' : '\n');
  const cible = source.replace(/\.ts$/, '.js');
  const entete =
    `// Fichier généré depuis ${path.basename(source)} par app/scripts/outils-ts.mjs (npm run outils-ts) :\n` +
    `// modifier le .ts, jamais ce fichier.\n`;
  const config = (await prettier.resolveConfig(cible)) ?? {};
  const formate = await prettier.format(shebang + entete + js, { ...config, filepath: cible });
  return retablirCommentaires(formate, cible, original.replace(/\r\n/g, '\n'), source);
}

/** Commentaires /* … *\/ de plusieurs lignes d'un fichier, dans l'ordre (lus par l'analyseur,
    jamais dans une chaîne ni un gabarit). */
function commentairesBloc(texte, fichier) {
  const trouves = new Map();
  const relever = (plages) => {
    for (const p of plages ?? [])
      if (p.kind === ts.SyntaxKind.MultiLineCommentTrivia && texte.slice(p.pos, p.end).includes('\n'))
        trouves.set(p.pos, p);
  };
  const visiter = (noeud) => {
    relever(ts.getLeadingCommentRanges(texte, noeud.pos));
    relever(ts.getTrailingCommentRanges(texte, noeud.end));
    ts.forEachChild(noeud, visiter);
  };
  const sf = ts.createSourceFile(fichier, texte, ts.ScriptTarget.Latest, true);
  visiter(sf);
  relever(ts.getLeadingCommentRanges(texte, sf.endOfFileToken.pos));
  return [...trouves.values()].sort((a, b) => a.pos - b.pos);
}

/* TypeScript écrit le code avec un retrait de 4 espaces et décale d'autant la suite des
   commentaires /* … *\/ ; Prettier remet le code à 2 espaces mais ne touche pas à
   l'intérieur des commentaires. Chaque commentaire reprend ici les lignes de la source,
   au retrait de sa première ligne dans le .js. */
function retablirCommentaires(js, cible, texteSource, source) {
  const colonne = (texte, pos) => pos - texte.lastIndexOf('\n', pos - 1) - 1;
  const normal = (c) =>
    c
      .split('\n')
      .map((l) => l.trimStart())
      .join('\n');
  const disponibles = new Map();
  for (const c of commentairesBloc(texteSource, source)) {
    const texte = texteSource.slice(c.pos, c.end);
    const cle = normal(texte);
    if (!disponibles.has(cle)) disponibles.set(cle, []);
    disponibles.get(cle).push({ texte, colonne: colonne(texteSource, c.pos) });
  }
  // Appariés dans l'ordre, remplacés en partant de la fin (positions du .js inchangées)
  const remplacements = [];
  for (const c of commentairesBloc(js, cible)) {
    const origine = (disponibles.get(normal(js.slice(c.pos, c.end))) ?? []).shift();
    if (!origine) continue;
    const ecart = colonne(js, c.pos) - origine.colonne;
    const lignes = origine.texte.split('\n').map((l, i) => {
      if (i === 0 || !l.trim() || !ecart) return l;
      return ecart > 0 ? ' '.repeat(ecart) + l : l.replace(new RegExp(`^ {0,${-ecart}}`), '');
    });
    remplacements.push([c, lignes.join('\n')]);
  }
  let sortie = js;
  for (const [c, texte] of remplacements.reverse()) sortie = sortie.slice(0, c.pos) + texte + sortie.slice(c.end);
  return sortie;
}

async function generer({ verifier }) {
  const enRetard = [];
  for (const [source, options] of sources()) {
    const cible = source.replace(/\.ts$/, '.js');
    const attendu = await compiler(source, options);
    const actuel = fs.existsSync(cible) ? fs.readFileSync(cible, 'utf8').replace(/\r\n/g, '\n') : null;
    if (actuel === attendu) continue;
    if (verifier) enRetard.push(relatif(cible));
    else {
      fs.writeFileSync(cible, attendu);
      console.log(`✓ ${relatif(cible)}`);
    }
  }
  if (enRetard.length) {
    console.error(`✗ Fichiers .js pas à jour avec leur .ts (lancer npm run outils-ts) :\n  ${enRetard.join('\n  ')}`);
    process.exitCode = 1;
  } else if (verifier) console.log('✓ outils en TypeScript : .js à jour');
}

function verifierTypes() {
  let erreurs = 0;
  for (const fichier of configurations()) {
    const config = lireConfiguration(fichier);
    const programme = ts.createProgram({
      rootNames: config.fileNames,
      options: { ...config.options, noEmit: true },
      projectReferences: config.projectReferences,
    });
    const diagnostics = ts.getPreEmitDiagnostics(programme);
    erreurs += diagnostics.length;
    if (diagnostics.length) console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics, hote));
    else console.log(`✓ types : ${relatif(fichier)}`);
  }
  if (erreurs) {
    console.error(`✗ ${erreurs} erreur(s) de types dans _outils`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--types')) verifierTypes();
  else await generer({ verifier: args.includes('--verifier') });
}
