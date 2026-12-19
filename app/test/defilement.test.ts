// Défilement des pages (src/main/smooth-scroll, 2.14.1) : le script injecté, écrit en
// TypeScript (src/renderer/injecte/defilement.ts) et compilé à la construction, s'exécute
// dans une page, s'installe une seule fois et suit le mode choisi.

import { test } from 'vitest';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { isAppUrl, scriptPour, validMode } from '../src/main/smooth-scroll';

test('mode et pages concernées', () => {
  assert.equal(validMode('smooth'), 'smooth');
  assert.equal(validMode('n’importe quoi'), 'default');
  assert.ok(isAppUrl('file:///C:/ula/index.html'));
  assert.ok(isAppUrl('http://127.0.0.1:5173/quiz/'));
  assert.ok(!isAppUrl('https://github.com/'));
});

test('le script injecté s’installe une fois puis change seulement de mode', () => {
  const ecouteurs: string[] = [];
  const window: Record<string, unknown> = {
    addEventListener: (type: string) => ecouteurs.push(type),
  };
  const contexte = vm.createContext({ window, document: {}, Element: class {} });
  const code = scriptPour('smooth');
  assert.doesNotMatch(code, /^\s*(export|import)\b/m, 'Le script ne doit plus être un module.');
  vm.runInContext(code, contexte);
  assert.equal((window.__ulaScroll as { mode: string }).mode, 'smooth');
  vm.runInContext(scriptPour('off'), contexte);
  assert.equal((window.__ulaScroll as { mode: string }).mode, 'off');
  assert.deepEqual(ecouteurs, ['wheel'], 'La molette ne doit être suivie qu’une fois.');
});
