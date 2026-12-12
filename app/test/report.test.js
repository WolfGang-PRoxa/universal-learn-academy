'use strict';
// « Signaler un problème » (src/report.js, 2.14.0) : issue préremplie du dépôt public.

const test = require('node:test');
const assert = require('node:assert/strict');
const { fitBody, issueUrl, reportBody } = require('../src/report.js');

const input = { version: '2.14.0', system: 'Windows 10.0.26100 x64' };

test('corps avec environnement, sans journal', () => {
  const body = reportBody(input);
  assert.match(body, /## Description\n_To be completed/);
  assert.match(body, /- Universal Learn Academy: 2\.14\.0\n- System: Windows 10\.0\.26100 x64$/);
  assert.doesNotMatch(body, /## Log/);
});

test('journal joint dans un bloc de texte', () => {
  const body = reportBody({ ...input, logLines: ['a', 'b'] });
  assert.match(body, /## Log \(last 2 lines\)\n\n```text\na\nb\n```$/);
});

test('un journal trop long perd ses lignes les plus anciennes', () => {
  const logLines = Array.from({ length: 200 }, (_, index) => `ligne ${index} ${'.'.repeat(60)}`);
  const body = fitBody({ ...input, logLines }, 2000);
  assert.ok(body.length <= 2000);
  assert.match(body, /ligne 199/);
  assert.doesNotMatch(body, /ligne 0 /);
});

test('adresse « New issue » du dépôt public, titre par défaut', () => {
  const url = new URL(issueUrl('WolfGang-PRoxa/universal-learn-academy', input));
  assert.equal(url.origin + url.pathname, 'https://github.com/WolfGang-PRoxa/universal-learn-academy/issues/new');
  assert.equal(url.searchParams.get('title'), 'Problem in Universal Learn Academy');
  assert.match(url.searchParams.get('body'), /2\.14\.0/);
});
