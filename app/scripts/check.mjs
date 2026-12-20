// Vérifications de l'application sans la lancer : `npm run check`.
// - syntaxe de tous les fichiers JavaScript (app/, _outils/app/, _outils/ula/) ;
// - langues des pages des outils : mêmes clés et mêmes variables en français et en anglais,
//   aucune clé utilisée manquante ; documentation : pages du sommaire dans chaque langue, liens valides ;
// - règles de contenu : les données personnelles sont écartées, le catalogue et les outils gardés ;
// - contrôle du paquet : un paquet qui contient un cours ou une donnée personnelle est refusé ;
// - contrôle du catalogue : une archive de cours piégée (tentatives, TP hors liste ou
//   modifié, adresse électronique, espace d'un profil) est refusée ;
// - « Proposer ce cours » : une proposition piégée (sources d'enseignants, chemin local,
//   nom du profil) est refusée, une propre est acceptée ;
// - espaces des profils : le travail s’écrit dans l’espace du profil, jamais dans explore/.
// La copie locale des outils, la synchronisation Git, les règles des raccourcis et les textes de
// l'hôte sont vérifiés par les tests unitaires (npm test, test/*.test.ts) depuis la 2.15.0.
//
// Options :
//   --paquet              contrôle aussi le paquet construit (dist/win-unpacked)
//   --lister-personnels   liste les fichiers suivis par git que les règles tiennent
//                         pour personnels (à ne jamais publier)

import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { controler as controlerCatalogue } from './catalogue.mjs';

const require = createRequire(import.meta.url);
const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const racine = path.resolve(app, '..');
const regles = require('./contenu-regles.cjs');
const echecs = [];
const verifier = (condition, message) => {
  if (!condition) echecs.push(message);
};
const args = new Set(process.argv.slice(2));
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex');

/* -- Liste des fichiers personnels suivis par git ------------------------------ */
if (args.has('--lister-personnels')) {
  const suivis = execFileSync('git', ['-c', 'core.quotepath=false', 'ls-files', '-z'], {
    cwd: racine,
    maxBuffer: 1 << 28,
  })
    .toString('utf8')
    .split('\0')
    .filter(Boolean);
  const parRaison = {};
  for (const c of suivis) {
    const r = regles.personnel(c);
    if (r) (parRaison[r.raison] ||= []).push(c);
  }
  for (const [raison, liste] of Object.entries(parRaison)) {
    console.log(`\n# ${raison} (${liste.length})`);
    for (const c of liste.slice(0, 200)) console.log(c);
    if (liste.length > 200) console.log(`… et ${liste.length - 200} autres`);
  }
  process.exit(0);
}

/* -- Syntaxe -------------------------------------------------------------------- */
const fichiersJs = [];
const parcourir = (dossier) => {
  for (const e of fs.readdirSync(dossier, { withFileTypes: true })) {
    const complet = path.join(dossier, e.name);
    if (e.isDirectory()) parcourir(complet);
    else if (/\.(c?m?js)$/.test(e.name)) fichiersJs.push(complet);
  }
};
for (const d of ['src', 'scripts']) parcourir(path.join(app, d));
parcourir(path.join(racine, '_outils', 'app'));
parcourir(path.join(racine, '_outils', 'ula'));
for (const f of fichiersJs) {
  // Pages des fenêtres (modules ES, construites par Vite : src/renderer)
  const module = f.endsWith('.mjs') || /[\\/]renderer[\\/]/.test(f);
  try {
    if (module)
      execFileSync(process.execPath, ['--input-type=module', '--check'], {
        input: fs.readFileSync(f),
        stdio: ['pipe', 'pipe', 'pipe'],
      });
    else execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
  } catch (e) {
    echecs.push(`Syntaxe : ${path.relative(racine, f)}\n${e.stderr}`);
  }
}

/* -- Règles de contenu -------------------------------------------------------------- */
const personnels = [
  'romain/L3/BDD/quiz_results/bd-cours-01/2026-10-01.json',
  'romain/L3/Codage/td_results/td-02.json',
  'romain/TODO.md',
  'romain/L3/SE_PS/TP/TP1_route/Coord/coord.c',
  'romain/administratif/certificat.pdf',
  'romain/Hop3x/hop3xEtudiant/data/trace/x.log',
  'alice/Prépa/maths/ula-lien.json',
  'alice/ula-profil.json',
  'TODO.md',
  'explore/informatique/codage/quiz_results/q/1.json',
  'explore/informatique/codage/td_results/td-01.json',
  'explore/informatique/programmation-systeme/TP/TP1_route/Coord/coord.c',
  'explore/langues/anglais-l1/LESSON 1 STUDENT.docx',
  'explore/mathematiques/mathematiques-ia/DM/script.ipynb',
  'explore/informatique/bases-de-donnees-3/TP9_PiauRomain.txt',
  '_outils/quiz/reglages.json',
  'CLAUDE.md',
  '.claude/settings.json',
  '_outils/numerisation/scans/explore/x.pdf',
  '_outils/todo/index.html',
  '_outils/todo/serveur/extension.js',
];
for (const c of personnels)
  verifier(regles.personnel(c) && regles.exclusion(c), `Donnée personnelle non écartée : ${c}`);
const gardes = [
  'index.html',
  'explore/informatique/index.html',
  'explore/informatique/bases-de-donnees-3/ula-cours.json',
  'explore/informatique/bases-de-donnees-3/generated_courses/cours-01.html',
  'explore/informatique/bases-de-donnees-3/generated_quizzes/quiz-bd-cours-01.html',
  'explore/informatique/bases-de-donnees-3/TD/TD1/enonce.pdf',
  'explore/mathematiques/probabilites-statistiques/cours/cours.pdf',
  '_outils/quiz/serveur/serveur.js',
  '_outils/app/principal.js',
  '_outils/ula/lib/espace.js',
];
for (const c of gardes) verifier(!regles.exclusion(c), `Fichier écarté à tort : ${c} (${regles.exclusion(c)?.raison})`);
for (const c of [
  'app/src/main/main.ts',
  '.gitignore',
  'lancer.bat',
  'explore/x/.DS_Store',
  'explore/informatique/codage/.ula-version.json',
])
  verifier(regles.exclusion(c) && !regles.personnel(c), `Règle « inutile » attendue : ${c}`);

/* -- Contrôle du paquet (outils seuls, ni cours ni données) ---------------------------- */
const { verifier: verifierPaquet } = require('./verifier-paquet.cjs');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ula-check-'));
const outilsGardes = gardes.filter((c) => c.startsWith('_outils/'));
function fauxPaquet(nom, fichiers, { asar = [] } = {}) {
  const res = path.join(temp, nom, 'resources');
  const manifeste = { version: 'x', fichiers: {} };
  for (const c of fichiers) {
    const f = path.join(res, 'outils', ...c.split('/'));
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, c);
    manifeste.fichiers[c] = { taille: c.length, empreinte: 'x' };
  }
  fs.writeFileSync(path.join(res, 'outils', regles.MANIFESTE), JSON.stringify(manifeste));
  fs.mkdirSync(path.join(res, 'app.asar.unpacked', 'node_modules', 'x'), { recursive: true });
  for (const c of asar) {
    const f = path.join(res, 'app.asar.unpacked', ...c.split('/'));
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, c);
  }
  return res;
}
const propre = verifierPaquet(fauxPaquet('propre', outilsGardes));
verifier(propre.problemes.length === 0, `Paquet propre refusé : ${propre.problemes.join(' ; ')}`);
for (const c of [
  '_outils/quiz/reglages.json',
  '_outils/numerisation/scans/x.pdf',
  '_outils/quiz/quiz_results/demo/1.json',
  'explore/informatique/codage/generated_courses/cours-01.html',
  'romain/L3/Codage/td_results/td-01.json',
  'TODO.md',
  '_outils/todo/index.html',
]) {
  const sale = verifierPaquet(fauxPaquet('sale-' + c.replace(/\W/g, '_'), [...outilsGardes, c]));
  verifier(
    sale.problemes.some((p) => p.includes(c)),
    `Paquet piégé avec ${c} accepté par le contrôle.`,
  );
}
verifier(
  verifierPaquet(fauxPaquet('sale-asar', outilsGardes, { asar: ['explore/informatique/codage/x.html'] })).problemes
    .length > 0,
  'Cours caché dans app.asar.unpacked accepté.',
);
const sansManifeste = path.join(temp, 'vide', 'resources');
fs.mkdirSync(sansManifeste, { recursive: true });
verifier(verifierPaquet(sansManifeste).problemes.length > 0, 'Paquet sans outils accepté.');

if (args.has('--paquet')) {
  const res = path.join(app, 'dist', 'win-unpacked', 'resources');
  if (!fs.existsSync(res)) echecs.push('Aucun paquet construit (dist/win-unpacked) : lancer npm run dist.');
  else {
    const r = verifierPaquet(res);
    verifier(!r.problemes.length, `Paquet construit refusé :\n  ${r.problemes.join('\n  ')}`);
    if (!r.problemes.length)
      console.log(`✓ dist/win-unpacked : ${r.fichiersOutils} fichiers d’outils, aucun cours ni donnée personnelle`);
  }
}

/* -- Contrôle du catalogue (archives de cours) ------------------------------------------ */
{
  const sujet = 'explore/informatique/programmation-systeme/TP/TP9/sujet.pdf';
  const liste = { [sujet]: { commit: 'x', source: sujet, empreinte: sha(sujet) } };
  const f = (chemin, texte = chemin) => ({ chemin, donnees: Buffer.from(texte) });
  const base = [f('explore/informatique/programmation-systeme/generated_courses/cours-01.html'), f(sujet)];
  const motif = [/eleve@exemple\.fr/i];
  verifier(
    controlerCatalogue(base, liste, motif).length === 0,
    `Cours propre refusé : ${controlerCatalogue(base, liste, motif).join(' ; ')}`,
  );
  const pieges = [
    f('explore/informatique/programmation-systeme/quiz_results/q/1.json'),
    f('explore/informatique/programmation-systeme/TP/TP9/main.c'),
    f(sujet, 'complété par l’étudiant'),
    f('explore/informatique/programmation-systeme/generated_courses/contact.html', 'Écrire à eleve@exemple.fr'),
    f('romain/L3/SE_PS/td_results/td-01.json'),
    f('explore/informatique/programmation-systeme/TD/rendu_PiauRomain.pdf'),
  ];
  for (const p of pieges) {
    const r = controlerCatalogue([...base.filter((b) => b.chemin !== p.chemin), p], liste, motif);
    verifier(r.length > 0, `Archive de cours piégée acceptée : ${p.chemin}`);
  }
  // La liste blanche réelle : uniquement des fichiers de TP du catalogue, sans autre donnée personnelle.
  // Elle n'existe que dans le dépôt de travail (le dépôt public ne la reçoit pas).
  const fichierTp = path.join(app, 'tp-fournis.json');
  const tp = fs.existsSync(fichierTp) ? JSON.parse(fs.readFileSync(fichierTp, 'utf8')).fichiers : {};
  for (const c of Object.keys(tp)) {
    const r = regles.exclusion(c, { tp: false });
    verifier(
      !r && regles.estTP(c),
      `tp-fournis.json contient ${c} (${r ? r.raison : 'hors des dossiers de TP du catalogue'})`,
    );
  }
}

/* -- « Proposer ce cours » --------------------------------------------------------------- */
const espace = require('../../_outils/ula/lib/espace.js');
const proposition = require('../../_outils/ula/lib/proposition.js');
const zip = require('../../_outils/ula/lib/zip.js');
{
  const r = path.join(temp, 'ula-proposition');
  const ecrire = (c, t) => {
    const f = path.join(r, ...c.split('/'));
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, t);
  };
  ecrire('alice/ula-profil.json', JSON.stringify({ format: 'ula-profil-1', nom: 'alice' }));
  const page =
    '<!DOCTYPE html><html lang="fr"><head><link rel="stylesheet" href="/_outils/charte/assets/cours.css"></head><body><h1>Suites</h1></body></html>';
  ecrire('alice/Perso/Suites/generated_courses/index.html', page);
  ecrire('alice/Perso/Suites/generated_quizzes/quiz-suites.html', page);
  ecrire('alice/Perso/Suites/quiz_results/q/1.json', '{}'); // jamais dans l'archive
  const ok = proposition.preparer(r, 'alice', 'alice/Perso/Suites', {
    titre: 'Suites numériques',
    domaine: 'mathematiques',
  });
  const noms = zip
    .lire(ok.archive)
    .map((e) => e.nom)
    .sort();
  verifier(
    noms.join() === 'generated_courses/index.html,generated_quizzes/quiz-suites.html,ula-cours.json',
    `Archive de proposition inattendue : ${noms.join(', ')}`,
  );
  verifier(/issues\/new\?title=/.test(ok.url), 'Adresse de l’issue préremplie absente.');
  const pieges = [
    ['alice/Perso/Suites/generated_courses/CM1 enseignant.pdf', '%PDF'],
    ['alice/Perso/Suites/generated_courses/chemin.html', 'Voir C:\\Users\\alice\\Documents\\notes.txt'],
    ['alice/Perso/Suites/generated_courses/signature.html', '<p>Rédigé par alice</p>'],
    ['alice/Perso/Suites/generated_quizzes/td_results/x.json', '{}'],
  ];
  for (const [c, t] of pieges) {
    ecrire(c, t);
    let refus = null;
    try {
      proposition.preparer(r, 'alice', 'alice/Perso/Suites', {});
    } catch (e) {
      refus = e;
    }
    verifier(refus && refus.problemes && refus.problemes.length, `Proposition piégée acceptée : ${c}`);
    fs.rmSync(path.join(r, ...c.split('/')));
  }
}

/* -- Espaces des profils ---------------------------------------------------------------- */
{
  const r = path.join(temp, 'ula');
  const ecrire = (c, t) => {
    const f = path.join(r, ...c.split('/'));
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, t);
  };
  ecrire(
    'explore/mathematiques/suites/ula-cours.json',
    JSON.stringify({ format: 'ula-cours-1', id: 'suites', titre: 'Suites', domaine: 'mathematiques' }),
  );
  ecrire('explore/mathematiques/suites/generated_quizzes/quiz.html', '<html></html>');
  const ancien = process.env.LOCALAPPDATA;
  process.env.LOCALAPPDATA = path.join(temp, 'local'); // mémoire du profil actif, isolée
  try {
    verifier(espace.profilActif(r) === null, 'Profil actif sans profil.');
    espace.creerProfil(r, 'Bob');
    verifier(espace.profilActif(r) === 'Bob', 'Seul profil non choisi d’office.');
    let erreur = null;
    try {
      espace.creerProfil(r, 'explore');
    } catch (e) {
      erreur = e;
    }
    verifier(erreur, 'Profil « explore » accepté.');
    espace.creerDossier(r, 'Bob', 'Bob', 'Réorientation');
    espace.ajouterCours(r, 'Bob', 'suites', 'Bob/Réorientation');
    const page = path.join(r, 'explore', 'mathematiques', 'suites', 'generated_quizzes', 'quiz.html');
    const t = espace.travailDePage(r, page);
    verifier(
      t.dossier && t.dossier.includes(path.join('Bob', 'Réorientation')),
      `Travail ailleurs que dans le cursus : ${t.dossier}`,
    );
    espace.creerProfil(r, 'Chloé');
    espace.choisirProfil(r, 'Chloé');
    const t2 = espace.travailDePage(r, page, { creer: true });
    verifier(
      t2.dossier &&
        t2.dossier.startsWith(path.join(r, 'Chloé')) &&
        fs.existsSync(path.join(t2.dossier, 'ula-lien.json')),
      'Lien non créé dans l’espace du profil actif.',
    );
    fs.mkdirSync(path.join(t2.dossier, 'quiz_results'), { recursive: true });
    fs.writeFileSync(path.join(t2.dossier, 'quiz_results', 'x.json'), '{}');
    erreur = null;
    try {
      espace.retirer(r, 'Chloé', path.relative(r, t2.dossier));
    } catch (e) {
      erreur = e;
    }
    verifier(
      erreur && fs.existsSync(path.join(t2.dossier, 'quiz_results', 'x.json')),
      'Un cours avec du travail a été retiré.',
    );
    const deplace = espace.deplacer(
      r,
      'Chloé',
      path.relative(r, t2.dossier).split(path.sep).join('/'),
      espace.creerDossier(r, 'Chloé', 'Chloé', 'Prépa'),
    );
    verifier(
      espace.lienDuCours(r, 'Chloé', 'suites') === path.resolve(r, deplace),
      'Lien introuvable après déplacement.',
    );
    espace.renommerProfil(r, 'Chloé', 'Chloe');
    verifier(
      espace.profilActif(r) === 'Chloe' && fs.existsSync(path.join(r, 'Chloe', 'Prépa')),
      'Renommage du profil incomplet.',
    );
    const explore = fs
      .readdirSync(path.join(r, 'explore', 'mathematiques', 'suites'))
      .sort()
      .join();
    verifier(explore === 'generated_quizzes,ula-cours.json', `explore/ modifié : ${explore}`);
  } finally {
    if (ancien === undefined) delete process.env.LOCALAPPDATA;
    else process.env.LOCALAPPDATA = ancien;
  }
}

/* -- Packs par niveau ----------------------------------------------------------------------- */
{
  const cat = require('../../_outils/ula/lib/catalogue.js');
  const ids = new Set(
    execFileSync('git', ['ls-files', '--', 'explore/*/*/ula-cours.json'], { cwd: racine })
      .toString('utf8')
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((f) => f.split('/')[2]),
  );
  const packs = fs.readdirSync(path.join(racine, 'explore', 'packs')).filter((n) => n.endsWith('.json'));
  verifier(packs.length >= 3, 'Packs L1, L2, L3 absents de explore/packs.');
  for (const n of packs) {
    const p = JSON.parse(fs.readFileSync(path.join(racine, 'explore', 'packs', n), 'utf8'));
    const pb = cat.verifierPack(p, ids);
    verifier(!pb.length && n === p.id + '.json', `explore/packs/${n} invalide : ${pb.join(', ')}`);
  }
  verifier(
    cat.verifierPack({ format: 'ula-pack-1', id: 'x', titre: 'X', cours: ['inconnu', 'inconnu'] }, ids).length >= 2,
    'Pack avec cours inconnu ou en double accepté.',
  );
  // Cursus exemples : uniquement des packs existants, un dossier valide pour chacun
  const idsPacks = new Set(packs.map((n) => n.replace(/\.json$/, '')));
  for (const n of fs.readdirSync(path.join(racine, 'explore', 'cursus')).filter((x) => x.endsWith('.json'))) {
    const c = JSON.parse(fs.readFileSync(path.join(racine, 'explore', 'cursus', n), 'utf8'));
    const pb = cat.verifierCursus(c, idsPacks);
    verifier(!pb.length && n === c.id + '.json', `explore/cursus/${n} invalide : ${pb.join(', ')}`);
  }
  verifier(
    cat.verifierCursus(
      { format: 'ula-cursus-1', id: 'x', titre: 'X', packs: [{ pack: 'inconnu', dossier: 'a/b' }] },
      idsPacks,
    ).length >= 2,
    'Cursus avec pack inconnu accepté.',
  );
  const { verifierTout } = await import('./manifestes.mjs');
  const pbManifestes = verifierTout();
  verifier(!pbManifestes.length, `Packs ou cursus invalides : ${pbManifestes.join(' ; ')}`);
  // Ranger un pack dans le cursus : dossier créé, cours déjà présents laissés à leur place
  const r = path.join(temp, 'ula-packs');
  const ecrire = (c, t) => {
    const f = path.join(r, ...c.split('/'));
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, t);
  };
  for (const id of ['a', 'b', 'c'])
    ecrire(
      `explore/informatique/${id}/ula-cours.json`,
      JSON.stringify({ format: 'ula-cours-1', id, titre: id.toUpperCase(), domaine: 'informatique' }),
    );
  ecrire('zoe/ula-profil.json', JSON.stringify({ format: 'ula-profil-1', nom: 'zoe' }));
  espace.ajouterCours(r, 'zoe', 'b', 'zoe', 'Mon B');
  const x = espace.ajouterPack(r, 'zoe', ['a', 'b', 'c'], 'L1');
  verifier(x.ajoutes.join() === 'a,c' && x.presents.join() === 'b', `Pack rangé incorrectement : ${JSON.stringify(x)}`);
  verifier(
    fs.existsSync(path.join(r, 'zoe', 'Mon B', 'ula-lien.json')) &&
      fs.readdirSync(path.join(r, 'zoe', 'L1')).length === 2,
    'Cours déjà au cursus déplacé ou dupliqué.',
  );
  const y = espace.ajouterPack(r, 'zoe', ['a', 'b', 'c'], 'L1');
  verifier(!y.ajoutes.length, 'Pack rangé deux fois en double.');
}

/* -- Langues et documentation ----------------------------------------------------------- */
// Chaque dictionnaire a les mêmes clés et les mêmes {variables} en français et en
// anglais ; toute clé utilisée existe ; chaque page du sommaire de la documentation
// existe dans les deux langues, et ses liens (page:, parametres:) mènent quelque part.
{
  const vm = await import('node:vm');
  const variables = (x) => (String(x).match(/\{\w+\}/g) || []).sort().join(',');
  const comparer = (nom, dicos) => {
    const fr = dicos.fr;
    for (const [langue, d] of Object.entries(dicos)) {
      if (langue === 'fr') continue;
      for (const k of Object.keys(fr)) {
        if (!(k in d)) echecs.push(`${nom} : clé « ${k} » absente en ${langue}`);
        else if (variables(fr[k]) !== variables(d[k]))
          echecs.push(`${nom} : variables différentes pour « ${k} » (${langue})`);
      }
      for (const k of Object.keys(d)) if (!(k in fr)) echecs.push(`${nom} : clé « ${k} » absente en français`);
    }
  };
  const lire = (rel) => fs.readFileSync(path.join(racine, rel), 'utf8');
  const tousLesJs = (dossier, exclure) => {
    const r = [];
    (function p(d) {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const c = path.join(d, e.name);
        if (e.isDirectory()) {
          if (!exclure || !exclure.test(c)) p(c);
        } else if (/\.c?js$/.test(e.name)) r.push(c);
      }
    })(dossier);
    return r;
  };

  // Hôte : textes de src/shared/i18n vérifiés par TypeScript et test/i18n.test.ts

  // Programme des outils : _outils/app/textes.js
  const textesApp = require('../../_outils/app/textes.js').TEXTES;
  comparer('_outils/app/textes.js', textesApp);
  for (const f of tousLesJs(path.join(racine, '_outils', 'app'))) {
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bt\(\s*["']([\w.]+)["']/g))
      if (!(m[1] in textesApp.fr)) echecs.push(`${path.relative(racine, f)} : clé « ${m[1]} » absente de textes.js`);
  }

  // Barre du haut : TEXTES_BARRE de cours.ts (source TypeScript, formatée par Prettier)
  const coursTs = lire('_outils/charte/assets/cours.ts');
  const barre = coursTs.match(/const TEXTES_BARRE(?:: [^=]+)? = (\{[\s\S]*?\n {2}\});/);
  if (!barre) echecs.push('cours.ts : TEXTES_BARRE introuvable');
  else {
    const dicos = vm.runInNewContext('(' + barre[1] + ')');
    comparer('TEXTES_BARRE (cours.ts)', dicos);
    for (const m of coursTs.matchAll(/\btb\(\s*["'](\w+)["']/g))
      if (!(m[1] in dicos.fr)) echecs.push(`cours.ts : clé « ${m[1]} » absente de TEXTES_BARRE`);
  }

  // Accueil : _outils/ula/assets/textes.js
  const bac = { window: {} };
  vm.runInNewContext(lire('_outils/ula/assets/textes.js'), bac);
  const accueil = bac.window.ULA_TEXTES;
  comparer('_outils/ula/assets/textes.js', accueil);
  const accueilJs = lire('_outils/ula/assets/accueil.js');
  for (const m of accueilJs.matchAll(/\bTn?\(\s*["']([\w.]*\w)["']/g))
    if (!(m[1] in accueil.fr)) echecs.push(`accueil.js : clé « ${m[1]} » absente de textes.js`);
  for (const m of accueilJs.matchAll(/["'](outils\.\w+)["']\]/g))
    for (const k of [m[1], m[1] + 'Aide'])
      if (!(k in accueil.fr)) echecs.push(`accueil.js : clé « ${k} » absente de textes.js`);
  for (const d of (accueilJs.match(/var DOMAINES = \[([^\]]*)\]/) || [null, ''])[1].match(/\w+/g) || [])
    if (!(`domaine.${d}` in accueil.fr)) echecs.push(`accueil.js : domaine « ${d} » sans nom dans textes.js`);

  // Pages de l'outil de quiz (portail ; écrans des quiz et des TD) : _outils/quiz/assets/js/textes.js
  const bacQuiz = { window: { QuizApp: {} } };
  vm.runInNewContext(lire('_outils/quiz/assets/js/textes.js'), bacQuiz);
  const textesQuiz = bacQuiz.window.QuizApp.TEXTES;
  comparer('_outils/quiz/assets/js/textes.js', textesQuiz);
  for (const f of tousLesJs(path.join(racine, '_outils', 'quiz', 'assets', 'js'))) {
    const x = fs.readFileSync(f, 'utf8');
    for (const m of x.matchAll(/\bTx?\(\s*["']([\w.-]*\w)["']/g))
      if (!(m[1] in textesQuiz.fr))
        echecs.push(`${path.relative(racine, f)} : clé « ${m[1]} » absente de quiz/assets/js/textes.js`);
    for (const m of x.matchAll(/\bTn\(\s*["']([\w.-]*\w)["']/g))
      for (const k of [m[1] + '.un', m[1] + '.plusieurs'])
        if (!(k in textesQuiz.fr))
          echecs.push(`${path.relative(racine, f)} : clé « ${k} » absente de quiz/assets/js/textes.js`);
  }
  // Documentation (pages, liens, ancres, sections des paramètres) : test/documentation.test.ts
}

fs.rmSync(temp, { recursive: true, force: true });

if (echecs.length) {
  console.error(`✗ ${echecs.length} problème(s) :\n- ${echecs.join('\n- ')}`);
  process.exit(1);
}
console.log(
  `✓ ${fichiersJs.length} fichiers JavaScript, langues et documentation, règles de contenu, paquet, catalogue et proposition piégés refusés, espaces des profils vérifiés.`,
);
