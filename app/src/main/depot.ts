/* Dépôts GitHub de l'application.
   - Le dépôt public (universal-learn-academy) reçoit le contenu publiable et les
     releases : c'est lui que lisent les mises à jour. Repris de « build.publish » de
     package.json, que lisent aussi les scripts (catalogue, dépôt public).
   - Le dépôt de travail (ula, ex-studies) reste privé : tentatives, TD, TODO, TP en cours.
   L'identifiant de l'application garde l'ancien nom (studies) : il fixe la clé d'installation
   Windows, et le changer casserait les mises à jour des installations existantes. */

import paquet from '../../package.json';

const [publication] = paquet.build.publish;

export const DEPOT_PUBLIC = { proprietaire: publication.owner, nom: publication.repo };
export const DEPOT = DEPOT_PUBLIC; // releases et mises à jour
export const ID_APP = paquet.build.appId;
export const URL_RELEASES = `https://github.com/${DEPOT.proprietaire}/${DEPOT.nom}/releases`;
