// Documentation intégrée (resources/doc) : chaque page du sommaire existe dans chaque langue avec
// son titre « # », et ses liens mènent quelque part (page et ancre connues, section des
// paramètres existante, guide, https). Repris de scripts/check.mjs (2.15.0) ; la mise en forme
// est celle de la fenêtre (src/renderer/doc/markdown.ts).

import { expect, test } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ancre, rendre } from '../src/renderer/doc/markdown';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENU = path.join(APP, 'resources', 'doc');
const sommaire = JSON.parse(fs.readFileSync(path.join(CONTENU, 'sommaire.json'), 'utf8')) as {
  groupes: { id: string; titre: Record<string, string>; pages: string[] }[];
};
const ids = sommaire.groupes.flatMap((g) => g.pages);

/** Sections des paramètres : ids des entrées de leur sommaire (['id', 'p.nav.…']). */
function sectionsParametres(): Set<string> {
  const dossier = path.join(APP, 'src', 'renderer', 'parametres');
  const sources = fs
    .readdirSync(dossier, { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.(js|ts|tsx)$/.test(f))
    .map((f) => fs.readFileSync(path.join(dossier, f), 'utf8'))
    .join('\n');
  return new Set([...sources.matchAll(/\['([a-z-]+)', 'p\.nav\./g)].map((m) => m[1]!));
}

test.each(['fr', 'en'])('documentation en %s : pages, titres et liens', (langue) => {
  const echecs: string[] = [];
  const sections = sectionsParametres();
  expect(sections.size, 'sections des paramètres introuvables').toBeGreaterThan(5);
  for (const g of sommaire.groupes) if (!g.titre[langue]) echecs.push(`groupe « ${g.id} » sans titre`);
  const ancres: Record<string, Set<string>> = {};
  const textes: Record<string, string> = {};
  for (const id of ids) {
    const f = path.join(CONTENU, langue, id + '.md');
    if (!fs.existsSync(f)) {
      echecs.push(`page ${id}.md absente`);
      continue;
    }
    const md = fs.readFileSync(f, 'utf8');
    textes[id] = md;
    if (!/^#\s+\S/m.test(md)) echecs.push(`${id}.md sans titre « # »`);
    ancres[id] = new Set([...md.matchAll(/^#{1,4}\s+(.+)$/gm)].map((m) => ancre(m[1]!)));
  }
  for (const [id, md] of Object.entries(textes)) {
    for (const [, genre, cible = ''] of md.matchAll(/\]\(([a-z]+):([^)\s]*)\)/g)) {
      if (genre === 'page') {
        const [page = '', a] = cible.split('#');
        if (!ids.includes(page)) echecs.push(`${id}.md renvoie à une page inconnue (${cible})`);
        else if (a && !ancres[page]?.has(a)) echecs.push(`${id}.md renvoie à une ancre inconnue (${cible})`);
      } else if (genre === 'parametres') {
        if (cible && !sections.has(cible)) echecs.push(`${id}.md renvoie à une section inconnue (${cible})`);
      } else if (genre !== 'guide' && genre !== 'https') echecs.push(`${id}.md, lien non reconnu (${genre}:${cible})`);
    }
  }
  expect(echecs).toEqual([]);
});

test('mise en forme : blocs, titres de niveau 2, texte échappé', () => {
  const { blocs, titres, html } = rendre(
    '# Titre\n\nIntro <b>\n\n## Une `section`\n\n- a\n  - b\n\n---\n\n| x | y |\n|---|---|\n| 1 | 2 |\n\n> **Note** voir [là](page:x)',
  );
  expect(blocs.map((b) => b.genre)).toEqual(['h1', 'p', 'h2', 'ul', 'hr', 'div', 'aside']);
  expect(blocs[0]).toMatchObject({ id: 'titre', contenu: 'Titre' });
  expect(titres).toEqual([{ id: 'une-section', texte: 'Une section' }]);
  expect(html).toContain('Intro &lt;b&gt;');
  expect(html).toContain('<ul><li>a<ul><li>b</li></ul></li></ul>');
  expect(html).toContain(
    '<aside class="encadre info"><p><strong>Note</strong> voir <a href="page:x">là</a></p></aside>',
  );
});
