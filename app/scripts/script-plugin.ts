// Scripts injectés dans les pages (2.15.0), écrits en TypeScript : `import code from
// './fichier.ts?script'` donne le script compilé en JavaScript, sous forme de texte, prêt à
// passer à executeJavaScript. Repris de CV Studio (scripts/cv-runtime-plugin.ts).

import fs from 'node:fs';
import ts from 'typescript';
import type { Plugin } from 'vite';

const SUFFIXE = '?script';

/**
 * Compile un script de page écrit en TypeScript en JavaScript lisible (commentaires et mise
 * en page gardés, pas de minification). La source n'est un module que pour la vérification
 * des types : sa ligne `export {}` est retirée.
 */
export function compilerScript(source: string, fichier = 'script.ts'): string {
  const { outputText } = ts.transpileModule(source, {
    fileName: fichier,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      removeComments: false,
      verbatimModuleSyntax: false,
    },
  });
  return outputText.replace(/^export \{\};\s*$/m, '').trimEnd() + '\n';
}

/** Greffon Vite des imports `?script`. */
export function scriptPlugin(): Plugin {
  return {
    name: 'ula:script',
    enforce: 'pre',
    async resolveId(source, importer) {
      if (!source.endsWith(SUFFIXE)) return null;
      const resolu = await this.resolve(source.slice(0, -SUFFIXE.length), importer, { skipSelf: true });
      return resolu ? resolu.id + SUFFIXE : null;
    },
    load(id) {
      if (!id.endsWith(SUFFIXE)) return null;
      const fichier = id.slice(0, -SUFFIXE.length);
      this.addWatchFile(fichier);
      return `export default ${JSON.stringify(compilerScript(fs.readFileSync(fichier, 'utf8'), fichier))};`;
    },
  };
}
