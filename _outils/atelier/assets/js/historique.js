// Fichier généré depuis historique.ts par app/scripts/outils-ts.mjs (npm run outils-ts) :
// modifier le .ts, jamais ce fichier.
/* ==========================================================================
   Atelier · historique d'annulation (Atelier.Historique)
   Garde des instantanés du modèle (en JSON). Un geste continu (glisser une
   classe, taper du texte) n'enregistre qu'un état : l'espace de travail
   appelle enregistrer() à la fin du geste.
   ========================================================================== */

(function (A) {
  'use strict';

  function Historique(max) {
    this.max = max || 100;
    this.etats = [];
    this.position = -1;
  }
  const P = Historique.prototype;
  P.enregistrer = function (modele) {
    const s = JSON.stringify(modele);
    if (this.etats[this.position] === s) return false;
    this.etats = this.etats.slice(0, this.position + 1);
    this.etats.push(s);
    if (this.etats.length > this.max) this.etats.shift();
    this.position = this.etats.length - 1;
    return true;
  };
  P.peutAnnuler = function () {
    return this.position > 0;
  };
  P.peutRetablir = function () {
    return this.position < this.etats.length - 1;
  };
  P.annuler = function () {
    if (!this.peutAnnuler()) return null;
    this.position--;
    return JSON.parse(this.etats[this.position]);
  };
  P.retablir = function () {
    if (!this.peutRetablir()) return null;
    this.position++;
    return JSON.parse(this.etats[this.position]);
  };
  P.vider = function (modele) {
    this.etats = [];
    this.position = -1;
    if (modele) this.enregistrer(modele);
  };

  A.Historique = Historique;
})(window.Atelier);
