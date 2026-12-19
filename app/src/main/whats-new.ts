/* Nouveautés après une mise à jour (2.14.1, comme IMP, Lantern et Modding Manager).

   Au premier lancement d'une nouvelle version, si le réglage « Montrer les
   nouveautés » est actif, les paramètres s'ouvrent sur « Mises à jour » et montrent
   les sections du journal des modifications (CHANGELOG.md ou CHANGELOG.fr.md selon
   la langue) publiées depuis la version lancée la dernière fois. Le bouton « Voir les
   nouveautés » de la même carte les montre à la demande (version installée).

   Les deux journaux sont livrés avec l'application (extraResources) ; en
   développement, ils sont lus à la racine du dépôt. */

import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

import type { Langue } from '../shared/api';
import type * as Reglages from './reglages';

const SECTION = /^## \[(\d+\.\d+\.\d+)\](?:\s*-\s*(\S+))?\s*$/;

export function compareVersions(a: string, b: string): number {
  const x = String(a).split('.').map(Number);
  const y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}

/** Sections « ## [X.Y.Z] - date » du journal : [{ version, date, body }], dans l'ordre du fichier. */
export interface Section {
  version: string;
  date: string;
  body: string;
}

export function parseChangelog(text: string): Section[] {
  const sections: { version: string; date: string; lines: string[] }[] = [];
  let current: (typeof sections)[number] | null = null;
  for (const line of String(text || '').split(/\r?\n/)) {
    const m = SECTION.exec(line);
    if (m) {
      current = { version: m[1], date: m[2] || '', lines: [] };
      sections.push(current);
    } else if (/^## /.test(line))
      current = null; // [Unreleased] et autres titres
    else if (current) current.lines.push(line);
  }
  return sections.map((s) => ({ version: s.version, date: s.date, body: s.lines.join('\n').trim() }));
}

/** Sections publiées après « from » (exclue) jusqu'à « to » (incluse), la plus récente d'abord. */
export function notesBetween(text: string, from: string | null, to: string): Section[] {
  return parseChangelog(text)
    .filter((s) => (!from || compareVersions(s.version, from) > 0) && compareVersions(s.version, to) <= 0)
    .sort((a, b) => compareVersions(b.version, a.version));
}

function changelogFile(language: Langue): string {
  const name = language === 'fr' ? 'CHANGELOG.fr.md' : 'CHANGELOG.md';
  return app.isPackaged ? path.join(process.resourcesPath, name) : path.join(app.getAppPath(), '..', name);
}

export function readChangelog(language: Langue): string {
  try {
    return fs.readFileSync(changelogFile(language), 'utf8');
  } catch {
    return '';
  }
}

/**
 * Au démarrage : la version a-t-elle changé depuis le dernier lancement ? Renvoie
 * { from, to } si des nouveautés sont à montrer, sinon null. La version lancée est
 * notée dans les réglages (updates.lastVersion), une fois pour toutes.
 */
export function checkAtStartup(reglages: typeof Reglages): { from: string; to: string } | null {
  const { updates } = reglages.lire();
  const to = app.getVersion();
  const from = updates.lastVersion;
  if (from === to) return null;
  reglages.modifier({ updates: { lastVersion: to } });
  // Première installation : rien à annoncer ; retour à une version plus ancienne non plus
  if (!from || compareVersions(to, from) <= 0 || updates.showNotes === false) return null;
  return { from, to };
}
