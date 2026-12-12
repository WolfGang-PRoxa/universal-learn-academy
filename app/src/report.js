'use strict';
/* Signalement d'un problème (« Signaler un problème », standard d'apps-hub) : page
   « New issue » du dépôt public, déjà remplie. Aucun compte n'est nécessaire dans
   l'application : la personne relit et valide l'issue sur GitHub. Les intitulés sont en
   anglais quelle que soit la langue de l'application (issues lues par le développeur).
   Sans Electron, testé à part (test/report.test.js). */

/** GitHub refuse les adresses trop longues : le texte est raccourci au-delà de cette taille. */
const MAX_BODY = 6000;

function reportBody({ description = '', version = '?', system = '?', logLines = [] }) {
  const parts = [
    '## Description',
    String(description).trim() || '_To be completed: what happened, and what was expected._',
    '',
    '## Environment',
    `- Universal Learn Academy: ${version}`,
    `- System: ${system}`,
  ];
  if (logLines.length) {
    parts.push('', `## Log (last ${logLines.length} lines)`, '', '```text', ...logLines, '```');
  }
  return parts.join('\n');
}

/** Raccourcit le corps en gardant la fin du journal (les lignes les plus récentes). */
function fitBody(input, max = MAX_BODY) {
  const lines = [...(input.logLines || [])];
  let body = reportBody({ ...input, logLines: lines });
  while (body.length > max && lines.length) {
    lines.shift();
    body = reportBody({ ...input, logLines: lines });
  }
  return body.length > max ? `${body.slice(0, max - 1)}…` : body;
}

function issueUrl(repo, { title = '', ...input }) {
  const query = new URLSearchParams({
    title: String(title).trim() || 'Problem in Universal Learn Academy',
    body: fitBody(input),
  });
  return `https://github.com/${repo}/issues/new?${query}`;
}

module.exports = { MAX_BODY, reportBody, fitBody, issueUrl };
