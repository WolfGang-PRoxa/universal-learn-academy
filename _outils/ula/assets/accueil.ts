/* ==========================================================================
   Accueil d'Universal Learn Academy (_outils/ula/accueil.html)
   Servi par le serveur local à la place de /index.html (et des accueils de
   domaine absents). Tout passe par l'API /api/ula/… (extension
   _outils/ula/serveur/extension.js) :
     - profils : choisir, créer (prérempli avec le nom de la session), renommer ;
     - cursus : dossiers libres et cours, créer, renommer, déplacer, retirer,
       proposer un cours de son espace au catalogue ;
     - cours installés (explore/), par domaine, à ajouter à son cursus ;
     - catalogue en ligne : télécharger, mettre à jour, supprimer un cours.
   ========================================================================== */
(function () {
  'use strict';

  // Identifiants des domaines ; leurs noms sont dans textes.js (domaine.<id>)
  const DOMAINES = ['informatique', 'mathematiques', 'langues', 'communication', 'sciences', 'lettres', 'autres'];
  const main = document.getElementById('ula') as HTMLElement;
  // Lus par charger() avant le premier rendu
  let etat!: EtatAccueil,
    cursus!: ReponseCursus,
    progression: Record<string, Matiere> = {},
    catalogue: ListeCatalogue | null = null;
  const domaineSeul = (location.pathname.match(/^\/explore\/([^/]+)\/index\.html$/) || [])[1] || null;

  /* -- Textes (textes.js) ---------------------------------------------------- */

  // Langue de l'application (cours.js la lit dans l'agent utilisateur et prévient
  // par « ula:langue ») ; français hors de l'application
  const TEXTES: Textes = window.ULA_TEXTES || { fr: {} };
  function langue() {
    const l = window.ulaLangueCourante ? window.ulaLangueCourante() : 'fr';
    return TEXTES[l] ? l : 'fr';
  }
  function locale() {
    return langue() === 'en' ? 'en-GB' : 'fr-FR';
  }
  function T(cle: string, vars?: Vars): string {
    const d = TEXTES[langue()];
    const x = d[cle] != null ? d[cle] : TEXTES.fr[cle] != null ? TEXTES.fr[cle] : cle;
    return x.replace(/\{(\w+)\}/g, function (m: string, k: string) {
      return vars && vars[k] != null ? String(vars[k]) : m;
    });
  }
  // Variante au singulier (clé « .un ») quand n vaut 1
  function Tn(cle: string, n: number, vars?: Vars): string {
    vars = vars || {};
    if (vars.n == null) vars.n = n;
    const d = TEXTES[langue()];
    return T(n === 1 && d[cle + '.un'] != null ? cle + '.un' : cle, vars);
  }
  function nomDomaine(id: string): string {
    const x = T('domaine.' + id);
    return x === 'domaine.' + id ? id : x;
  }

  /* -- Outils ------------------------------------------------------------- */

  function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    classe?: string | null,
    texte?: string | null,
  ): HTMLElementTagNameMap[K] {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texte != null) e.textContent = texte;
    return e;
  }
  function bouton(texte: string, classe: string | null, action: () => unknown): HTMLButtonElement {
    const b = el('button', 'ula-bouton' + (classe ? ' ' + classe : ''), texte);
    b.type = 'button';
    b.addEventListener('click', function () {
      b.disabled = true;
      Promise.resolve()
        .then(action)
        .catch(afficherErreur)
        .then(function () {
          b.disabled = false;
        });
    });
    return b;
  }
  function lien(texte: string, href: string, classe?: string | null): HTMLAnchorElement {
    const a = el('a', classe || null, texte);
    a.href = href;
    return a;
  }
  function api<R = unknown>(methode: string, route: string, corps?: unknown): Promise<R> {
    const init: RequestInit & { headers: Record<string, string> } = { method: methode, headers: {} };
    if (corps !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(corps);
    }
    return fetch('/api/' + route, init).then(function (r) {
      return r
        .json()
        .catch(function () {
          return {};
        })
        .then(function (d: { erreur?: string; problemes?: string[] }) {
          if (!r.ok || (d && d.erreur)) {
            const e: ErreurApi = new Error((d && d.erreur) || T('erreur.statut', { statut: r.status }));
            e.problemes = d && d.problemes;
            throw e;
          }
          return d as R;
        });
    });
  }
  function afficherErreur(e: ErreurApi) {
    const texte =
      e.message + (e.problemes && e.problemes.length ? '\n\n- ' + e.problemes.slice(0, 20).join('\n- ') : '');
    return demander({ titre: T('dialogue.erreur'), texte: texte, seulementOk: true });
  }
  function urlPage(chemin: string): string {
    return '/' + chemin.split('/').map(encodeURIComponent).join('/');
  }

  // Petit dialogue (window.prompt n'existe pas dans l'application de bureau)
  function demander<R extends ReponsesDialogue = Record<string, string>>(o: OptionsDialogue): Promise<R | null> {
    const d = document.getElementById('dialogue') as HTMLDialogElement;
    (document.getElementById('dialogue-titre') as HTMLElement).textContent = o.titre || '';
    const t = document.getElementById('dialogue-texte') as HTMLElement;
    t.textContent = o.texte || '';
    t.style.whiteSpace = 'pre-line';
    t.hidden = !o.texte;
    const zone = document.getElementById('dialogue-champs') as HTMLElement;
    zone.innerHTML = '';
    const champs: Record<string, SaisieDialogue> = {};
    (o.champs || []).forEach(function (c, i) {
      const id = 'champ-' + i;
      const l = el('label', null, c.libelle);
      l.htmlFor = id;
      let x: SaisieDialogue;
      if (c.choix) {
        x = el('select');
        c.choix.forEach(function (ch) {
          const op = el('option', null, ch.texte);
          op.value = ch.valeur;
          x.appendChild(op);
        });
      } else if (c.long) x = el('textarea');
      else if (c.fichiers) {
        const f = el('input');
        f.type = 'file';
        f.multiple = true;
        if (c.accept) f.accept = c.accept;
        x = f;
      } else if (c.case) {
        const k = el('input');
        k.type = 'checkbox';
        k.checked = c.valeur !== false;
        x = k;
      } else {
        x = el('input');
        x.type = 'text';
      }
      x.id = id;
      if (c.valeur != null && !c.case) x.value = String(c.valeur);
      if (c.case) {
        l.textContent = '';
        l.className = 'ula-case';
        l.appendChild(x);
        l.appendChild(document.createTextNode(' ' + c.libelle));
        zone.appendChild(l);
      } else {
        zone.appendChild(l);
        zone.appendChild(x);
      }
      champs[c.nom] = x;
    });
    const err = document.getElementById('dialogue-erreur') as HTMLElement;
    err.hidden = true;
    const ok = document.getElementById('dialogue-ok') as HTMLButtonElement;
    ok.textContent = o.ok || 'OK';
    ok.classList.toggle('danger', Boolean(o.danger));
    // valider(champs) : le bouton OK reste grisé tant qu'elle renvoie faux
    ok.disabled = false;
    zone.oninput = null;
    zone.onchange = null;
    const valider = o.valider;
    if (valider) {
      const verifier = function () {
        ok.disabled = !valider(champs);
      };
      zone.oninput = verifier;
      zone.onchange = verifier;
      verifier();
    }
    const annuler = d.querySelector('[value=annuler]') as HTMLButtonElement;
    annuler.textContent = T('dialogue.annuler');
    annuler.hidden = Boolean(o.seulementOk);
    return new Promise<R | null>(function (resolve) {
      // Réponse lue à l'envoi du formulaire (et pas à l'événement « close », que
      // Chromium peut retarder quand la fenêtre est masquée)
      let fini = false;
      function finir(valeur: string | null) {
        if (fini) return;
        fini = true;
        d.onclose = null;
        form.onsubmit = null;
        d.oncancel = null;
        if (d.open) d.close(valeur || '');
        if (valeur !== 'ok') return resolve(null);
        const r: ReponsesDialogue = {};
        Object.keys(champs).forEach(function (k) {
          const c = champs[k];
          r[k] =
            c instanceof HTMLInputElement && c.type === 'checkbox'
              ? c.checked
              : c instanceof HTMLInputElement && c.type === 'file'
                ? Array.prototype.slice.call(c.files || [])
                : c.value;
        });
        resolve(r as R);
      }
      const form = d.querySelector('form') as HTMLFormElement;
      form.onsubmit = function (e) {
        e.preventDefault();
        const v = e.submitter ? (e.submitter as HTMLButtonElement).value : 'ok';
        if (v === 'ok' && ok.disabled) return;
        finir(v);
      };
      d.oncancel = function () {
        finir(null);
      };
      // Annuler n'est pas un bouton d'envoi : Entrée dans un champ valide (bouton OK)
      annuler.onclick = function () {
        finir(null);
      };
      d.onclose = function () {
        finir(d.returnValue);
      };
      d.returnValue = '';
      d.showModal();
      const premier = zone.querySelector<SaisieDialogue>('input,select,textarea');
      if (premier) {
        premier.focus();
        if (premier instanceof HTMLInputElement || premier instanceof HTMLTextAreaElement) premier.select();
      }
    });
  }

  /* -- Chargement -------------------------------------------------------------- */

  function charger() {
    return Promise.all([
      api<EtatAccueil>('GET', 'ula/etat'),
      api<ReponseCursus>('GET', 'ula/cursus'),
      api<{ matieres?: Matiere[] }>('GET', 'catalogue').catch(function () {
        return { matieres: [] };
      }),
    ])
      .then(function (r) {
        etat = r[0];
        cursus = r[1];
        progression = {};
        (r[2].matieres || []).forEach(function (m) {
          if (m.id) progression[m.id] = m;
        });
        rendre();
        if (etat.profil && !domaineSeul)
          chargerSoumissions().then(function () {
            if (
              soumissions.some(function (x) {
                return x.cadre;
              })
            )
              montrerCadre();
          });
        guetterMisesAJour();
      })
      .catch(function (e) {
        main.querySelectorAll('section, #attente').forEach(function (x) {
          x.remove();
        });
        const p = el('p', 'ula-erreur', T('erreur.serveur', { message: e.message }));
        main.appendChild(p);
      });
  }

  function coursInstalle(id: string) {
    return (
      (etat.cours || []).find(function (c) {
        return c.id === id;
      }) || null
    );
  }

  function rendre() {
    main.querySelectorAll('section, #attente, .ula-erreur').forEach(function (x) {
      x.remove();
    });
    if (domaineSeul) {
      const nom = nomDomaine(domaineSeul);
      (document.getElementById('titre') as HTMLElement).textContent = nom;
      document.title = nom + ' · ULA';
      (document.getElementById('chapeau') as HTMLElement).textContent = T('domaine.chapeau');
      const fil = document.querySelector('.fil') as HTMLElement;
      if (!fil.querySelector('a')) fil.insertBefore(lien('ULA', '/index.html'), document.getElementById('fil-courant'));
      (document.getElementById('fil-courant') as HTMLElement).textContent = nom;
      main.appendChild(sectionCours(domaineSeul));
      return;
    }
    // Profils : volet latéral repliable dès qu'il en existe un ; sinon, accueil de création
    const page = main.parentNode as HTMLElement;
    const ancien = page.querySelector(':scope > .ula-volet-profils');
    if (ancien) ancien.remove();
    page.classList.toggle('avec-volet', etat.profils.length > 0);
    if (etat.profils.length) {
      page.insertBefore(voletProfils(), main);
      if (window.charteVoletLateral) window.charteVoletLateral();
    } else main.appendChild(sectionProfils());
    if (etat.profil) {
      main.appendChild(sectionCursus());
      const so = sectionSoumissions();
      if (so) main.appendChild(so);
    }
    // Soumissions reçues : seulement chez l'administrateur du catalogue (admin-soumissions.js)
    if (window.ULA_ADMIN) window.ULA_ADMIN.rendre(main);
    main.appendChild(sectionCatalogue());
    main.appendChild(sectionOutils());
    if (location.hash === '#catalogue') {
      const s = document.getElementById('catalogue');
      if (s) s.scrollIntoView();
    }
  }

  /* -- Profils ------------------------------------------------------------------- */

  function sectionProfils() {
    const s = el('section');
    s.appendChild(el('h2', null, T('profil.titre')));
    if (!etat.profils.length) {
      s.appendChild(el('p', null, T('profil.bienvenue')));
      const form = el('form', 'ula-actions');
      const champ = el('input');
      champ.type = 'text';
      champ.value = etat.session;
      champ.setAttribute('aria-label', T('profil.nomAria'));
      champ.className = 'ula-champ';
      const choix = el('select');
      choix.className = 'ula-champ';
      choix.setAttribute('aria-label', T('profil.cursusAria'));
      const aucun = el('option', null, T('profil.cursusAucun'));
      aucun.value = '';
      choix.appendChild(aucun);
      const caseL = el('label', 'ula-case');
      const caseT = el('input');
      caseT.type = 'checkbox';
      caseT.checked = true;
      caseL.appendChild(caseT);
      caseL.appendChild(document.createTextNode(' ' + T('profil.telecharger')));
      const ok = el('button', 'ula-bouton principal', T('profil.creer'));
      ok.type = 'submit';
      form.appendChild(champ);
      form.appendChild(choix);
      form.appendChild(caseL);
      form.appendChild(ok);
      cursusExemples().then(function (liste) {
        liste.forEach(function (c) {
          const o = el(
            'option',
            null,
            T('profil.cursusOption', { titre: c.titre, n: c.nombre, taille: taille(c.taille) }),
          );
          o.value = c.id;
          choix.appendChild(o);
        });
        if (liste.length) choix.value = liste[0].id;
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        ok.disabled = true;
        creerProfil2(champ.value, choix.value, caseT.checked)
          .catch(afficherErreur)
          .then(function () {
            ok.disabled = false;
          });
      });
      s.appendChild(form);
      s.appendChild(el('p', 'ula-note', T('profil.cursusNote')));
      return s;
    }
    return s;
  }

  // Suppression d'un profil : confirmée en retapant son nom, dans le dialogue de la page
  function supprimerProfil(nom: string) {
    return demander({
      titre: T('profil.supprimerTitre', { nom: nom }),
      texte: T('profil.supprimerTexte', { nom: nom }),
      champs: [{ nom: 'nom', libelle: T('profil.supprimerLibelle', { nom: nom }), valeur: '' }],
      ok: T('profil.supprimerOk'),
      danger: true,
      valider: function (c) {
        return c.nom.value.trim() === nom;
      },
    }).then(function (r) {
      if (r && r.nom.trim() === nom)
        return api('POST', 'ula/profils/supprimer', { nom: nom, confirmation: r.nom.trim() }).then(charger);
    });
  }

  function voletProfils() {
    const s = el('aside', 'volet-lateral ula-volet-profils');
    s.id = 'profils';
    s.setAttribute('aria-labelledby', 'profils-titre');
    const titre = el('h2', null, T('profil.titrePluriel'));
    titre.id = 'profils-titre';
    s.appendChild(titre);
    const liste = el('div', 'ula-profils');
    etat.profils.forEach(function (p) {
      const b = el('button', 'ula-profil', p.nom);
      b.title = p.nom;
      b.type = 'button';
      b.setAttribute('aria-pressed', String(p.nom === etat.profil));
      b.addEventListener('click', function () {
        if (p.nom === etat.profil) return;
        api('PUT', 'ula/profil', { nom: p.nom }).then(charger).catch(afficherErreur);
      });
      liste.appendChild(b);
    });
    s.appendChild(liste);
    s.appendChild(el('p', 'ula-note', etat.profil ? T('profil.actif', { nom: etat.profil }) : T('profil.choisir')));
    const act2 = el('div', 'ula-actions');
    act2.appendChild(
      bouton(T('profil.nouveau'), 'discret', function () {
        return creerProfil('');
      }),
    );
    if (etat.profil)
      act2.appendChild(
        bouton(T('profil.renommer', { nom: etat.profil }), 'discret', function () {
          return demander({
            titre: T('profil.renommerTitre'),
            champs: [{ nom: 'nom', libelle: T('profil.nouveauNom'), valeur: etat.profil }],
            ok: T('profil.renommerOk'),
          }).then(function (r) {
            if (r) return api('POST', 'ula/profils/renommer', { ancien: etat.profil, nouveau: r.nom }).then(charger);
          });
        }),
      );
    if (etat.profil)
      act2.appendChild(
        bouton(T('profil.ouvrirDossier'), 'discret', function () {
          return api('POST', 'ula/ouvrir', { chemin: etat.profil });
        }),
      );
    if (etat.profil)
      act2.appendChild(
        bouton(T('profil.supprimer', { nom: etat.profil }), 'discret danger', function () {
          return supprimerProfil(etat.profil as string);
        }),
      );
    s.appendChild(act2);
    return s;
  }

  // Cursus exemples du catalogue en ligne (liste vide si le catalogue ne répond pas)
  function cursusExemples() {
    return api<ListeCatalogue>('GET', 'ula/catalogue')
      .then(function (c) {
        catalogue = catalogue || c;
        return c.cursus || [];
      })
      .catch(function (): CursusEnLigne[] {
        return [];
      });
  }

  function creerProfil(valeur?: string) {
    return cursusExemples().then(function (liste) {
      const options = [{ valeur: '', texte: T('profil.aucunCursus') }].concat(
        liste.map(function (c) {
          return {
            valeur: c.id,
            texte: T('profil.cursusChoix', { titre: c.titre, n: c.nombre, taille: taille(c.taille) }),
          };
        }),
      );
      return demander<{ nom: string; cursus: string; telecharger: boolean }>({
        titre: T('profil.nouveauTitre'),
        texte: T('profil.nouveauTexte') + (liste.length ? '' : '\n' + T('profil.horsLigne')),
        champs: [
          { nom: 'nom', libelle: T('profil.nomAria'), valeur: valeur || '' },
          { nom: 'cursus', libelle: T('profil.cursusAria'), choix: options },
          { nom: 'telecharger', libelle: T('profil.telecharger'), case: true, valeur: true },
        ],
        ok: T('profil.creerOk'),
      }).then(function (r) {
        if (r) return creerProfil2(r.nom, r.cursus, r.telecharger);
      });
    });
  }

  function creerProfil2(nom: string, cursus: string | null, telecharger: boolean) {
    return api<EtatAccueil>('POST', 'ula/profils', {
      nom: nom,
      cursus: cursus || null,
      telecharger: telecharger !== false,
    }).then(function (r) {
      return charger().then(function () {
        return compteRenduCursus(r.cursusExemple);
      });
    });
  }

  function compteRenduCursus(x: EtatAccueil['cursusExemple']) {
    if (!x) return;
    if (x.erreur) return demander({ titre: T('profil.cree'), texte: x.erreur, seulementOk: true });
    const c = x as CursusApplique;
    if (c.telechargement) suivreTravail();
    let texte = Tn('cursus.pret', c.cours, {
      titre: c.titre,
      dossiers: c.dossiers
        .map(function (d) {
          return d.split('/').pop();
        })
        .join(', '),
    });
    if (c.telechargement) texte += '\n' + Tn('cursus.telechargement', c.aTelecharger);
    else if (c.aTelecharger) texte += '\n' + Tn('cursus.restants', c.aTelecharger);
    return demander({ titre: T('cursus.pretTitre'), texte: texte, seulementOk: true });
  }

  /* Mises à jour des cours installés : le serveur les cherche de lui-même (au démarrage,
     puis toutes les 6 heures) et les télécharge en arrière-plan ; l'accueil regarde de
     temps en temps s'il y a un travail en cours pour en montrer l'avancement. */
  let infosMaj: EtatTravail | null = null; // dernier état connu (verification, misAJour)
  let guet: ReturnType<typeof setInterval> | null = null;
  function nombreMisAJour(t: EtatTravail | null) {
    return t && t.misAJour ? t.misAJour.length : 0;
  }
  function lireTravail() {
    return api<EtatTravail>('GET', 'ula/catalogue/travail').then(function (t) {
      const avant = nombreMisAJour(infosMaj);
      infosMaj = t;
      if (t.actif) suivreTravail();
      else if (nombreMisAJour(t) > avant) {
        // Mise à jour finie entre deux coups d'œil : cours et note à relire
        catalogue = null;
        charger();
      }
      return t;
    });
  }
  function guetterMisesAJour() {
    lireTravail().catch(function () {});
    if (guet || !etat || etat.source) return;
    guet = setInterval(function () {
      if (!suivi) lireTravail().catch(function () {});
    }, 15000);
  }
  function chercherMisesAJour() {
    return api<EtatTravail>('POST', 'ula/catalogue/verifier').then(function (t): unknown {
      infosMaj = t;
      if (t.actif) return suivreTravail();
      const v = t.verification;
      if (v && v.erreur) throw new Error(T('maj.erreur', { message: v.erreur }));
      return demander({ titre: T('maj.titre'), texte: T('maj.aJour'), seulementOk: true });
    });
  }
  function noteMisesAJour() {
    const faits = (infosMaj && infosMaj.misAJour) || [];
    if (!faits.length) return null;
    return el(
      'p',
      'ula-note',
      Tn('maj.faits', faits.length, {
        liste: faits
          .map(function (c) {
            return c.titre || c.id;
          })
          .join(', '),
      }),
    );
  }

  // Bandeau des téléchargements en arrière-plan (cursus exemple, « Tout télécharger »,
  // mises à jour des cours)
  let suivi: ReturnType<typeof setInterval> | null = null;
  function suivreTravail() {
    if (suivi) return;
    const bandeau = el('p', 'ula-attente');
    bandeau.id = 'ula-travail';
    main.insertBefore(bandeau, main.querySelector('section'));
    suivi = setInterval(function () {
      api<EtatTravail>('GET', 'ula/catalogue/travail')
        .then(function (t) {
          const b = document.getElementById('ula-travail') || bandeau;
          if (!b.isConnected) main.insertBefore(b, main.querySelector('section'));
          infosMaj = t;
          if (t.actif) {
            b.textContent =
              T(t.motif === 'maj' ? 'travail.maj' : 'travail.progression', {
                fait: (t.faits as number) + (t.deja as number),
                total: t.total,
              }) + (t.enCours ? ' · ' + t.enCours + '…' : '');
            return;
          }
          clearInterval(suivi as ReturnType<typeof setInterval>);
          suivi = null;
          b.remove();
          catalogue = null; // états « installé » ou « mise à jour disponible » à relire
          charger().then(function () {
            if (t.erreurs && t.erreurs.length)
              demander({
                titre: T('travail.incompletTitre'),
                texte: Tn('travail.incomplet', t.erreurs.length, {
                  liste: t.erreurs
                    .map(function (e) {
                      return e.id + ' : ' + e.erreur;
                    })
                    .join('\n- '),
                }),
                seulementOk: true,
              });
          });
        })
        .catch(function () {});
    }, 1500);
  }

  /* -- Cursus ---------------------------------------------------------------------- */

  function dossiers(n: NoeudCursus, liste?: string[]): string[] {
    liste = liste || [];
    if (n.type === 'profil' || n.type === 'dossier') {
      liste.push(n.chemin);
      (n.enfants || []).forEach(function (e) {
        dossiers(e, liste);
      });
    }
    return liste;
  }
  function libelleDossier(chemin: string) {
    const segs = chemin.split('/');
    return segs.length === 1 ? T('cursus.racine') : segs.slice(1).join(' › ');
  }

  function resumeProgression(id: string) {
    const m = progression[id];
    if (!m) return '';
    const faits = m.quiz.filter(function (q) {
      return q.tentatives && q.tentatives.nombre;
    }).length;
    const t = (m.travaux || []).filter(function (x) {
      return x.commences;
    }).length;
    const parts: string[] = [];
    const travaux = m.travaux || [];
    if (m.quiz.length) parts.push(T('cursus.quizFaits', { faits: faits, total: m.quiz.length }));
    if (travaux.length) parts.push(T('cursus.tdCommences', { faits: t, total: travaux.length }));
    return parts.join(' · ');
  }

  // Menu « ⋯ » d'un bloc ou d'un cours : les actions rares (renommer, déplacer…)
  // restent à portée sans encombrer les boutons des cours
  function menuActions(boutons: HTMLButtonElement[], libelle?: string) {
    const d = el('details', 'ula-menu');
    const s = el('summary', 'ula-menu-bouton', '⋯');
    s.title = libelle || T('cursus.actions');
    s.setAttribute('aria-label', libelle || T('cursus.actions'));
    d.appendChild(s);
    const liste = el('div', 'ula-menu-liste');
    boutons.forEach(function (b) {
      b.addEventListener('click', function () {
        d.open = false;
      });
      liste.appendChild(b);
    });
    d.appendChild(liste);
    return d;
  }
  document.addEventListener('click', function (e) {
    document.querySelectorAll<HTMLDetailsElement>('details.ula-menu[open]').forEach(function (d) {
      if (!d.contains(e.target as Node | null)) d.open = false;
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape')
      document.querySelectorAll<HTMLDetailsElement>('details.ula-menu[open]').forEach(function (d) {
        d.open = false;
      });
  });

  // Actions d'un dossier, d'un cours ou d'un cours de l'espace (menu « ⋯ »)
  function actionsNoeud(n: NoeudCursus) {
    const b: HTMLButtonElement[] = [];
    if (n.type === 'dossier') {
      b.push(
        bouton(T('cursus.ajouterCours'), null, function () {
          return ajouterCours(null, n.chemin);
        }),
      );
      b.push(
        bouton(T('cursus.sousDossier'), null, function () {
          return nouveauDossier(n.chemin);
        }),
      );
      if (nombreCours(n) > 1)
        b.push(
          bouton(T('liste.proposerPack'), null, function () {
            return proposerListe(n, 'pack');
          }),
        );
      if (
        (n.enfants || []).filter(function (e) {
          return e.type === 'dossier' && nombreCours(e);
        }).length > 1
      )
        b.push(
          bouton(T('liste.proposerCursus'), null, function () {
            return proposerListe(n, 'cursus');
          }),
        );
    }
    if (n.type === 'perso')
      b.push(
        bouton(T('cursus.soumettre'), null, function () {
          return soumettre(n);
        }),
      );
    b.push(
      bouton(T('cursus.renommer'), null, function () {
        return demander({
          titre: T('cursus.renommerTitre'),
          champs: [{ nom: 'nom', libelle: T('profil.nouveauNom'), valeur: n.nom }],
          ok: T('profil.renommerOk'),
        }).then(function (r) {
          if (r) return api('POST', 'ula/cursus/renommer', { chemin: n.chemin, nom: r.nom }).then(charger);
        });
      }),
    );
    b.push(
      bouton(T('cursus.deplacer'), null, function () {
        const choix = dossiers(cursus.arbre as NoeudCursus)
          .filter(function (d) {
            return (
              d !== n.chemin && d.indexOf(n.chemin + '/') !== 0 && d !== n.chemin.split('/').slice(0, -1).join('/')
            );
          })
          .map(function (d) {
            return { valeur: d, texte: libelleDossier(d) };
          });
        if (!choix.length)
          return demander({ titre: T('cursus.deplacerTitre'), texte: T('cursus.deplacerAucun'), seulementOk: true });
        return demander({
          titre: T('cursus.deplacerNom', { nom: n.nom }),
          champs: [{ nom: 'vers', libelle: T('cursus.versDossier'), choix: choix }],
          ok: T('cursus.deplacerOk'),
        }).then(function (r) {
          if (r) return api('POST', 'ula/cursus/deplacer', { chemin: n.chemin, vers: r.vers }).then(charger);
        });
      }),
    );
    b.push(
      bouton(T('cursus.retirer'), null, function () {
        return demander({
          titre: T('cursus.retirerTitre', { nom: n.nom }),
          texte: n.type === 'lien' ? T('cursus.retirerCours') : T('cursus.retirerDossier'),
          ok: T('cursus.retirerOk'),
        }).then(function (r) {
          if (r) return api('POST', 'ula/cursus/retirer', { chemin: n.chemin }).then(charger);
        });
      }),
    );
    b.push(
      bouton(T('cursus.ouvrirDossier'), null, function () {
        return api('POST', 'ula/ouvrir', { chemin: n.chemin });
      }),
    );
    return b;
  }

  // Bouton de cours : pastille de la couleur de la matière, titre, ligne d'état.
  // Avec href, le cours s'ouvre ; avec action (cours absent : téléchargement), elle
  // est lancée au clic.
  function boutonCours(o: {
    titre: string;
    teinte?: string;
    info?: string;
    absent?: boolean;
    href?: string | null;
    action?: (() => unknown) | null;
  }) {
    // Lien ou bouton : `disabled` ne sert qu'au bouton (sans effet sur un lien)
    const x = (o.href ? lien('', o.href, 'ula-cours-bouton') : el('button', 'ula-cours-bouton')) as HTMLButtonElement;
    if (!o.href) x.type = 'button';
    if (o.teinte) x.dataset.matiere = o.teinte;
    if (o.absent) x.classList.add('absent');
    x.appendChild(el('span', 'ula-pastille'));
    const t = el('span', 'ula-cours-texte');
    t.appendChild(el('span', 'ula-cours-titre', o.titre));
    if (o.info) t.appendChild(el('span', 'ula-cours-info', o.info));
    x.appendChild(t);
    if (o.action) {
      x.addEventListener('click', function () {
        if (x.disabled) return;
        x.disabled = true;
        Promise.resolve()
          .then(o.action as () => unknown)
          .catch(afficherErreur)
          .then(function () {
            x.disabled = false;
          });
      });
    } else if (!o.href) x.disabled = true;
    return x;
  }

  function itemCursus(n: NoeudCursus) {
    const li = el('li', 'ula-item');
    let b;
    if (n.type === 'lien') {
      const c = coursInstalle(n.cours as string);
      if (c) {
        const info = resumeProgression(n.cours as string);
        b = boutonCours({
          titre: c.titre,
          teinte: c.teinte,
          info: info || (c.accueil ? '' : T('cursus.infoOuvrirDossier')),
          href: c.accueil ? urlPage(c.accueil) : null,
          action: c.accueil
            ? null
            : function () {
                return api('POST', 'ula/ouvrir', { chemin: (c as CoursInstalle).chemin });
              },
        });
      } else {
        b = boutonCours({
          titre: n.nom,
          absent: true,
          info: etat.source ? T('cursus.absentExplore') : T('cursus.aTelecharger'),
          action: etat.source
            ? null
            : function () {
                return api('POST', 'ula/catalogue/installer-tout', { ids: [n.cours] }).then(suivreTravail);
              },
        });
      }
    } else {
      b = boutonCours({
        titre: n.nom,
        info: T('cursus.coursEspace'),
        href: urlPage(n.chemin + '/generated_courses/index.html'),
      });
    }
    li.appendChild(b);
    li.appendChild(menuActions(actionsNoeud(n), T('cursus.actionsSur', { nom: n.nom })));
    return li;
  }

  function nombreCours(n: NoeudCursus) {
    let k = 0;
    (function p(x: NoeudCursus) {
      (x.enfants || []).forEach(function (e) {
        if (e.type === 'dossier') p(e);
        else k++;
      });
    })(n);
    return k;
  }

  // En-tête d'un bloc : titre, ligne d'information, menu « ⋯ » éventuel
  function teteBloc(niveau: 'h3' | 'h4', titre: string, info: string, menu: HTMLElement | null) {
    const tete = el('div', 'ula-bloc-tete');
    const titres = el('div', 'ula-bloc-titres');
    titres.appendChild(el(niveau, null, titre));
    if (info) titres.appendChild(el('p', 'ula-cours-info', info));
    tete.appendChild(titres);
    if (menu) tete.appendChild(menu);
    return tete;
  }

  // Grilles de blocs sans trous : la grille extérieure a des colonnes de la largeur
  // d'un bouton de cours ; chaque bloc s'étend sur autant de colonnes qu'il a de cours
  // (toute la largeur au plus), et ses boutons se rangent sur ce même nombre de
  // colonnes. Un gros dossier occupe une bande entière, les petits se placent côte à
  // côte ; le dernier bloc d'une ligne s'élargit jusqu'au bord : ni trou, ni bloc
  // court à côté d'un bloc haut, et l'ordre est gardé.
  const observateur = window.ResizeObserver
    ? new ResizeObserver(function (entrees) {
        entrees.forEach(function (e) {
          repartir(e.target as HTMLElement);
        });
      })
    : null;
  function repartir(grille: HTMLElement) {
    const colonnes = getComputedStyle(grille).gridTemplateColumns.split(' ').filter(Boolean).length || 1;
    let ligne = 0,
      dernier: HTMLElement | null = null;
    function etendre(b: HTMLElement | null, place: number) {
      if (b && place > 0) b.style.gridColumn = 'span ' + (parseInt(b.dataset.span as string, 10) + place);
    }
    Array.prototype.forEach.call(grille.children, function (b: HTMLElement) {
      const n = Math.max(1, Math.min(colonnes, parseInt(b.dataset.cours as string, 10) || 1));
      // Le bloc ne tient plus sur la ligne : le précédent s'élargit jusqu'au bord,
      // et celui-ci ouvre la ligne suivante (l'ordre du cursus est gardé)
      if (ligne + n > colonnes) {
        etendre(dernier, colonnes - ligne);
        ligne = 0;
      }
      b.dataset.span = String(n);
      b.style.gridColumn = 'span ' + n;
      b.style.setProperty('--colonnes', String(n));
      ligne += n;
      dernier = b;
      if (ligne === colonnes) {
        ligne = 0;
        dernier = null;
      }
    });
    etendre(dernier, ligne ? colonnes - ligne : 0);
  }
  function ajusterBlocs(grille: HTMLElement) {
    requestAnimationFrame(function () {
      repartir(grille);
    });
    if (observateur) observateur.observe(grille);
    else
      window.addEventListener('resize', function () {
        repartir(grille);
      });
  }

  /* -- Ordre des blocs de « Mon cursus » (2.14.1) -----------------------------------------
     Présentation seulement : un bloc de la racine se glisse par son en-tête, ou se déplace
     par son menu « ⋯ » (Afficher avant, Afficher après). L'ordre est gardé dans la fiche
     du profil (POST cursus/order) ; les dossiers ne bougent pas sur le disque. */
  function blocsOrdonnables(grille: HTMLElement): HTMLElement[] {
    return Array.prototype.filter.call(grille.children, function (b: HTMLElement) {
      return b.dataset.nom !== undefined;
    }) as HTMLElement[];
  }
  function enregistrerOrdre(grille: HTMLElement) {
    repartir(grille);
    const noms = blocsOrdonnables(grille).map(function (b) {
      return b.dataset.nom;
    });
    return api('POST', 'ula/cursus/order', { names: noms }).then(charger);
  }
  function actionsOrdre(bloc: HTMLElement, place: PlaceBloc) {
    const b: HTMLButtonElement[] = [];
    if (!place.premier)
      b.push(
        bouton(T('cursus.afficherAvant'), null, function () {
          const grille = bloc.parentNode as HTMLElement;
          const liste = blocsOrdonnables(grille);
          const i = liste.indexOf(bloc);
          if (i > 0) grille.insertBefore(bloc, liste[i - 1]);
          return enregistrerOrdre(grille);
        }),
      );
    if (!place.dernier)
      b.push(
        bouton(T('cursus.afficherApres'), null, function () {
          const grille = bloc.parentNode as HTMLElement;
          const liste = blocsOrdonnables(grille);
          const i = liste.indexOf(bloc);
          if (i >= 0 && i < liste.length - 1) grille.insertBefore(bloc, liste[i + 1].nextSibling);
          return enregistrerOrdre(grille);
        }),
      );
    return b;
  }
  let blocGlisse: HTMLElement | null = null;
  function rendreDeplacable(bloc: HTMLElement, tete: HTMLElement, nom: string) {
    bloc.dataset.nom = nom;
    tete.draggable = true;
    tete.classList.add('ula-poignee');
    tete.title = T('cursus.glisserBloc');
    tete.addEventListener('dragstart', function (e) {
      const cible = e.target as Element;
      if (cible.closest && cible.closest('.ula-menu')) return e.preventDefault();
      const transfert = e.dataTransfer as DataTransfer;
      blocGlisse = bloc;
      bloc.classList.add('ula-glisse');
      transfert.effectAllowed = 'move';
      transfert.setData('text/plain', nom);
      try {
        transfert.setDragImage(bloc, 24, 18);
      } catch (err) {
        /* image par défaut */
      }
    });
    tete.addEventListener('dragend', function () {
      bloc.classList.remove('ula-glisse');
      blocGlisse = null;
      document.querySelectorAll('.ula-depot-avant, .ula-depot-apres').forEach(function (x) {
        x.classList.remove('ula-depot-avant', 'ula-depot-apres');
      });
    });
    // Côté du dépôt : la moitié haute-gauche du bloc visé place avant, l'autre après
    function avant(e: DragEvent) {
      const r = bloc.getBoundingClientRect();
      return (e.clientX - r.left) / r.width + (e.clientY - r.top) / r.height < 1;
    }
    bloc.addEventListener('dragover', function (e) {
      if (!blocGlisse || blocGlisse === bloc || blocGlisse.parentNode !== bloc.parentNode) return;
      e.preventDefault();
      (e.dataTransfer as DataTransfer).dropEffect = 'move';
      const a = avant(e);
      bloc.classList.toggle('ula-depot-avant', a);
      bloc.classList.toggle('ula-depot-apres', !a);
    });
    bloc.addEventListener('dragleave', function (e) {
      if (!bloc.contains(e.relatedTarget as Node | null)) bloc.classList.remove('ula-depot-avant', 'ula-depot-apres');
    });
    bloc.addEventListener('drop', function (e) {
      if (!blocGlisse || blocGlisse === bloc || blocGlisse.parentNode !== bloc.parentNode) return;
      e.preventDefault();
      const glisse = blocGlisse;
      const grille = bloc.parentNode as HTMLElement;
      bloc.classList.remove('ula-depot-avant', 'ula-depot-apres');
      grille.insertBefore(glisse, avant(e) ? bloc : bloc.nextSibling);
      enregistrerOrdre(grille).catch(afficherErreur);
    });
  }

  // Bloc d'un dossier du cursus : ses cours en grille de boutons, puis ses sous-dossiers.
  // place (blocs de la racine) : { premier, dernier } pour l'ordre des blocs (2.14.1)
  function blocDossier(n: NoeudCursus, sous: boolean, place?: PlaceBloc): HTMLElement {
    const bloc = el(sous ? 'div' : 'li', sous ? 'ula-sous-bloc' : 'ula-bloc');
    const k = nombreCours(n);
    if (!sous) bloc.dataset.cours = String(k);
    let actions = actionsNoeud(n);
    if (place) actions = actions.concat(actionsOrdre(bloc, place));
    const tete = teteBloc(
      sous ? 'h4' : 'h3',
      n.nom,
      Tn('cursus.nbCours', k),
      menuActions(actions, T('cursus.actionsDossier', { nom: n.nom })),
    );
    bloc.appendChild(tete);
    if (place) rendreDeplacable(bloc, tete, n.nom);
    const enfants = n.enfants || [];
    const cours = enfants.filter(function (e) {
      return e.type !== 'dossier';
    });
    if (cours.length) {
      const ul = el('ul', 'ula-boutons');
      cours.forEach(function (e) {
        ul.appendChild(itemCursus(e));
      });
      bloc.appendChild(ul);
    }
    enfants
      .filter(function (e) {
        return e.type === 'dossier';
      })
      .forEach(function (d) {
        bloc.appendChild(blocDossier(d, true));
      });
    if (!enfants.length) bloc.appendChild(el('p', 'ula-note', T('cursus.dossierVide')));
    return bloc;
  }

  function sectionCursus() {
    const s = el('section');
    s.id = 'cursus-section';
    s.appendChild(el('h2', null, T('cursus.titre')));
    const a = cursus.arbre;
    if (!a || !a.enfants.length) {
      s.appendChild(el('p', null, T('cursus.vide')));
    } else {
      const blocs = el('ul', 'ula-blocs ula-adaptatif');
      // Les cours rangés à la racine de l'espace forment leur propre bloc, en tête
      const aLaRacine = a.enfants.filter(function (e) {
        return e.type !== 'dossier';
      });
      if (aLaRacine.length) {
        const r = el('li', 'ula-bloc');
        r.appendChild(teteBloc('h3', T('cursus.horsDossier'), Tn('cursus.nbCours', aLaRacine.length), null));
        const ul = el('ul', 'ula-boutons');
        aLaRacine.forEach(function (e) {
          ul.appendChild(itemCursus(e));
        });
        r.appendChild(ul);
        r.dataset.cours = String(aLaRacine.length);
        blocs.appendChild(r);
      }
      // Un dossier sans aucun cours mais qui contient des fichiers (papiers, logiciel…)
      // n'est pas une partie du cursus : il ne prend pas de bloc, juste un bouton discret
      const autres: NoeudCursus[] = [];
      const dossiers: NoeudCursus[] = [];
      a.enfants
        .filter(function (e) {
          return e.type === 'dossier';
        })
        .forEach(function (d) {
          if (!nombreCours(d) && (d.fichiers || d.sousDossiers || (d.enfants || []).length)) autres.push(d);
          else dossiers.push(d);
        });
      // Dans l'ordre choisi par l'utilisateur (le serveur range a.enfants d'après le profil)
      dossiers.forEach(function (d, i) {
        blocs.appendChild(blocDossier(d, false, { premier: i === 0, dernier: i === dossiers.length - 1 }));
      });
      if (blocs.childNodes.length) {
        s.appendChild(blocs);
        ajusterBlocs(blocs);
      }
      if (autres.length) {
        const ligne = el('div', 'ula-actions ula-autres');
        ligne.appendChild(el('span', 'ula-cours-info', T('cursus.autresDossiers')));
        autres.forEach(function (d) {
          ligne.appendChild(
            bouton(d.nom, 'discret', function () {
              return api('POST', 'ula/ouvrir', { chemin: d.chemin });
            }),
          );
        });
        s.appendChild(ligne);
      }
    }
    const act = el('div', 'ula-actions');
    const manquants: string[] = [];
    (function p(n: NoeudCursus | null) {
      if (n && n.type === 'lien' && !coursInstalle(n.cours as string)) manquants.push(n.cours as string);
      ((n && n.enfants) || []).forEach(p);
    })(a);
    if (manquants.length && !etat.source)
      act.appendChild(
        bouton(Tn('cursus.toutTelecharger', manquants.length), 'principal', function () {
          return api('POST', 'ula/catalogue/installer-tout', { ids: manquants }).then(suivreTravail);
        }),
      );
    act.appendChild(
      bouton(T('cursus.plusDossier'), null, function () {
        return nouveauDossier(etat.profil as string);
      }),
    );
    act.appendChild(
      bouton(T('cursus.plusCours'), null, function () {
        return ajouterCours(null, etat.profil);
      }),
    );
    s.appendChild(act);
    return s;
  }

  function nouveauDossier(parent: string) {
    return demander({
      titre: T('cursus.nouveauDossier'),
      texte: T('cursus.dans', { dossier: libelleDossier(parent) }),
      champs: [{ nom: 'nom', libelle: T('cursus.nomDossier') }],
      ok: T('cursus.creer'),
    }).then(function (r) {
      if (r) return api('POST', 'ula/cursus/dossier', { parent: parent, nom: r.nom }).then(charger);
    });
  }

  function ajouterCours(id: string | null, dossier: string | null) {
    if (!etat.profil)
      return demander({ titre: T('cursus.ajouterTitre'), texte: T('cursus.choisirProfil'), seulementOk: true });
    const champs: ChampDialogue[] = [];
    if (!id) {
      const dejaLa: Record<string, boolean> = {};
      (function p(n: Partial<NoeudCursus>) {
        if (n.type === 'lien') dejaLa[n.cours as string] = true;
        (n.enfants || []).forEach(p);
      })(cursus.arbre || {});
      const choix = etat.cours
        .filter(function (c) {
          return !dejaLa[c.id];
        })
        .map(function (c) {
          return { valeur: c.id, texte: nomDomaine(c.domaine) + ' · ' + c.titre };
        });
      if (!choix.length)
        return demander({ titre: T('cursus.ajouterTitre'), texte: T('cursus.tousDeja'), seulementOk: true });
      champs.push({ nom: 'cours', libelle: T('cursus.coursInstalle'), choix: choix });
    }
    if (!dossier)
      champs.push({
        nom: 'dossier',
        libelle: T('cursus.dansDossier'),
        choix: dossiers(cursus.arbre as NoeudCursus).map(function (d) {
          return { valeur: d, texte: libelleDossier(d) };
        }),
      });
    return demander({
      titre: T('cursus.ajouterMonCursus'),
      texte: dossier ? T('cursus.dans', { dossier: libelleDossier(dossier) }) : '',
      champs: champs,
      ok: T('cursus.ajouter'),
    }).then(function (r) {
      if (r)
        return api('POST', 'ula/cursus/ajouter', { cours: id || r.cours, dossier: dossier || r.dossier }).then(charger);
    });
  }

  /* -- Soumissions de cours (« Soumettre ce cours », « Mes soumissions ») --------------- */

  let soumissions: SoumissionPublique[] = [];
  const ACTIFS: Partial<Record<string, number>> = { verification: 1, correction: 1, envoi: 1 };
  const OUTILS_IA = ['', 'Claude', 'ChatGPT', 'Gemini', 'other'];

  function duree(ms: number | null | undefined): string {
    if (ms == null) return '';
    const m = Math.round(ms / 60000);
    return m < 1
      ? Math.max(1, Math.round(ms / 1000)) + ' s'
      : m < 60
        ? m + ' min'
        : Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
  }
  function dateHeure(iso: string): string {
    try {
      return new Date(iso).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' });
    } catch (e) {
      return iso;
    }
  }

  function resumeGenerations(g: Generation[], court?: boolean): string {
    if (!g.length) return T(court ? 'soumettre.aucuneMesureCourt' : 'soumettre.aucuneMesure');
    const ia: Record<string, number> = {};
    let total = 0;
    g.forEach(function (x) {
      const cle = (x.fournisseur || '?') + (x.modele ? ' · ' + x.modele : '') + (x.effort ? ' · ' + x.effort : '');
      ia[cle] = (ia[cle] || 0) + 1;
      total += x.dureeMs || 0;
    });
    return T(court ? 'soumettre.mesuresCourt' : 'soumettre.mesures', {
      n: g.length,
      ia: Object.keys(ia)
        .map(function (k) {
          return k + ' (' + ia[k] + ')';
        })
        .join(', '),
      duree: duree(total),
    });
  }

  function soumettre(n: NoeudCursus) {
    return api<ApercuCours>('GET', 'ula/soumissions/apercu?chemin=' + encodeURIComponent(n.chemin)).then(function (a) {
      const f: Partial<FicheSoumission> = a.fiche || {};
      return demander<{
        titre: string;
        domaine: string;
        niveau: string;
        origine: string;
        description: string;
        outil: string;
        modele: string;
        effort: string;
        duree: string;
        ressources: string;
        notes: string;
        pseudonyme: string;
        licence: boolean;
      }>({
        titre: T('soumettre.titre', { nom: n.nom }),
        texte: T('soumettre.texte') + '\n\n' + resumeGenerations(a.generations || []),
        champs: [
          { nom: 'titre', libelle: T('proposer.titreCours'), valeur: f.titre || n.nom },
          {
            nom: 'domaine',
            libelle: T('proposer.domaine'),
            valeur: f.domaine,
            choix: DOMAINES.map(function (k) {
              return { valeur: k, texte: nomDomaine(k) };
            }),
          },
          { nom: 'niveau', libelle: T('proposer.niveau'), valeur: f.niveau },
          { nom: 'origine', libelle: T('proposer.origine'), valeur: f.origine },
          { nom: 'description', libelle: T('proposer.description'), valeur: f.description, long: true },
          {
            nom: 'outil',
            libelle: T('soumettre.outil'),
            choix: OUTILS_IA.map(function (k) {
              return {
                valeur: k,
                texte: k === '' ? T('soumettre.outilAucun') : k === 'other' ? T('soumettre.outilAutre') : k,
              };
            }),
          },
          { nom: 'modele', libelle: T('soumettre.modele') },
          { nom: 'effort', libelle: T('soumettre.effort') },
          { nom: 'duree', libelle: T('soumettre.duree') },
          { nom: 'ressources', libelle: T('soumettre.ressources'), long: true },
          { nom: 'notes', libelle: T('soumettre.notes'), long: true },
          { nom: 'pseudonyme', libelle: T('soumettre.pseudonyme') },
          { nom: 'licence', libelle: T('soumettre.licence'), case: true, valeur: false },
        ],
        ok: T('soumettre.verifier'),
      }).then(function (r) {
        if (!r) return;
        return api('POST', 'ula/soumissions', {
          chemin: n.chemin,
          infos: {
            titre: r.titre,
            domaine: r.domaine,
            niveau: r.niveau,
            origine: r.origine,
            description: r.description,
          },
          declare: {
            outil: r.outil,
            modele: r.modele,
            effort: r.effort,
            duree: r.duree,
            ressources: r.ressources,
            notes: r.notes,
          },
          pseudonyme: r.pseudonyme,
          licence: r.licence === true,
        }).then(function () {
          montrerCadre();
          return chargerSoumissions();
        });
      });
    });
  }

  // Titres des cours liés dans le cursus (id → titre), pour les listes proposées
  function titresDuCursus() {
    const t: Record<string, string> = {};
    (function p(n: NoeudCursus | null) {
      if (!n) return;
      if (n.type === 'lien')
        t[n.cours as string] = (coursInstalle(n.cours as string) || ({} as Partial<CoursInstalle>)).titre || n.nom;
      (n.enfants || []).forEach(p);
    })(cursus && cursus.arbre);
    return t;
  }

  /* Proposer un dossier du cursus comme pack ou comme cursus du catalogue */
  function proposerListe(n: NoeudCursus, type: 'pack' | 'cursus') {
    const titre = T(type === 'pack' ? 'liste.titrePack' : 'liste.titreCursus', { nom: n.nom });
    return api<ApercuListe>(
      'GET',
      'ula/soumissions/apercu-liste?type=' + type + '&chemin=' + encodeURIComponent(n.chemin),
    ).then(function (a): Promise<unknown> {
      if (a.problemes.length)
        return demander({ titre: titre, texte: a.problemes.concat(a.avertissements).join('\n'), seulementOk: true });
      // Sans problème, le contenu est composé
      const contenu = a.contenu as ContenuListe;
      const titres = titresDuCursus();
      const nom = function (id: string) {
        return titres[id] || id;
      };
      const lignes: string[] = [];
      if (type === 'pack')
        lignes.push(
          Tn('liste.coursRepris', (contenu.cours as string[]).length) +
            ' ' +
            (contenu.cours as string[]).map(nom).join(', ') +
            '.',
        );
      else
        (contenu.packs as NonNullable<ContenuListe['packs']>).forEach(function (p) {
          lignes.push('• ' + p.dossier + ' : ' + p.cours.map(nom).join(', ') + '.');
        });
      const champs: ChampDialogue[] = [{ nom: 'titre', libelle: T('liste.titre'), valeur: contenu.titre }];
      if (type === 'pack') champs.push({ nom: 'dossier', libelle: T('liste.dossier'), valeur: contenu.dossier });
      champs.push(
        { nom: 'description', libelle: T('proposer.description'), long: true },
        { nom: 'origine', libelle: T('liste.origine') },
        { nom: 'pseudonyme', libelle: T('soumettre.pseudonyme') },
        { nom: 'licence', libelle: T('liste.licence'), case: true, valeur: false },
      );
      return demander<{
        titre: string;
        dossier?: string;
        description: string;
        origine: string;
        pseudonyme: string;
        licence: boolean;
      }>({
        titre: titre,
        texte: [T(type === 'pack' ? 'liste.textePack' : 'liste.texteCursus'), lignes.join('\n')]
          .concat(a.avertissements.length ? [a.avertissements.join('\n')] : [])
          .join('\n\n'),
        champs: champs,
        ok: T('soumettre.verifier'),
        valider: function (c) {
          return (c.licence as HTMLInputElement).checked && c.titre.value.trim() !== '';
        },
      }).then(function (r) {
        if (!r) return;
        return api('POST', 'ula/soumissions', {
          type: type,
          chemin: n.chemin,
          infos: { titre: r.titre, dossier: r.dossier, description: r.description, origine: r.origine },
          pseudonyme: r.pseudonyme,
          licence: r.licence === true,
        }).then(function () {
          montrerCadre();
          return chargerSoumissions();
        });
      });
    });
  }

  /* Proposer des cours de profs (fichiers bruts) à l'administrateur */
  const SOURCES_MAX = 50 * 1024 * 1024;
  const SOURCES_TYPES =
    '.pdf,.ppt,.pptx,.pps,.ppsx,.doc,.docx,.odt,.odp,.ods,.xls,.xlsx,.csv,.rtf,.txt,.md,.tex,.png,.jpg,.jpeg,.gif,.webp,.svg,.c,.h,.cpp,.hpp,.java,.py,.ipynb,.js,.ts,.sql,.sh,.html,.htm,.css,.json,.xml,.yml,.yaml';
  function base64(fichier: File): Promise<string> {
    return new Promise(function (resolve, reject) {
      const r = new FileReader();
      r.onload = function () {
        resolve(String(r.result).split(',')[1] || '');
      };
      r.onerror = function () {
        reject(r.error || new Error(fichier.name));
      };
      r.readAsDataURL(fichier);
    });
  }
  function proposerSources() {
    return demander<{
      titre: string;
      domaine: string;
      niveau: string;
      etablissement: string;
      attentes: string;
      fichiers: File[];
      pseudonyme: string;
      droits: boolean;
      personnel: boolean;
    }>({
      titre: T('sources.titre'),
      texte: T('sources.texte'),
      champs: [
        { nom: 'titre', libelle: T('sources.matiere') },
        {
          nom: 'domaine',
          libelle: T('proposer.domaine'),
          choix: DOMAINES.map(function (k) {
            return { valeur: k, texte: nomDomaine(k) };
          }),
        },
        { nom: 'niveau', libelle: T('proposer.niveau') },
        { nom: 'etablissement', libelle: T('sources.etablissement') },
        { nom: 'attentes', libelle: T('sources.attentes'), long: true },
        { nom: 'fichiers', libelle: T('sources.fichiers'), fichiers: true, accept: SOURCES_TYPES },
        { nom: 'pseudonyme', libelle: T('soumettre.pseudonyme') },
        { nom: 'droits', libelle: T('sources.droits'), case: true, valeur: false },
        { nom: 'personnel', libelle: T('sources.personnel'), case: true, valeur: false },
      ],
      ok: T('soumettre.verifier'),
      valider: function (c) {
        const droits = c.droits as HTMLInputElement;
        const personnel = c.personnel as HTMLInputElement;
        const fichiers = c.fichiers as HTMLInputElement;
        return (
          droits.checked && personnel.checked && c.titre.value.trim() !== '' && (fichiers.files as FileList).length > 0
        );
      },
    }).then(function (r) {
      if (!r) return;
      const fichiers = r.fichiers;
      const total = fichiers.reduce(function (t, f) {
        return t + f.size;
      }, 0);
      if (total > SOURCES_MAX) throw new Error(T('sources.tropGros', { mo: Math.round(total / 1048576) }));
      return api<SoumissionPublique>('POST', 'ula/soumissions', {
        type: 'sources',
        infos: {
          titre: r.titre,
          domaine: r.domaine,
          niveau: r.niveau,
          etablissement: r.etablissement,
          attentes: r.attentes,
        },
        pseudonyme: r.pseudonyme,
        declarations: { droits: r.droits === true, personnel: r.personnel === true },
      }).then(function (s) {
        // Fichiers un par un, puis vérification ; un échec annule l'envoi
        return fichiers
          .reduce(function (suite: Promise<unknown>, f) {
            return suite.then(function () {
              return base64(f).then(function (d) {
                return api('POST', 'ula/soumissions/' + s.id + '/fichier', { nom: f.name, donnees: d });
              });
            });
          }, Promise.resolve())
          .then(function () {
            return agirSoumission(s.id, 'verifier');
          })
          .catch(function (e: unknown) {
            return api('POST', 'ula/soumissions/' + s.id + '/action', { action: 'annuler' })
              .catch(function () {})
              .then(function () {
                throw e;
              });
          });
      });
    });
  }

  /* Onglet « Mes cours » du catalogue : les cours créés dans l'espace du profil */
  function coursPersonnels() {
    const l: NoeudCursus[] = [];
    (function p(n: NoeudCursus | null) {
      if (!n) return;
      if (n.type === 'perso') l.push(n);
      (n.enfants || []).forEach(p);
    })(cursus && cursus.arbre);
    return l;
  }
  function soumissionDuCours(chemin: string) {
    return (
      soumissions.find(function (x) {
        return (x.type || 'cours') === 'cours' && x.chemin === chemin && x.etat !== 'annulee';
      }) || null
    );
  }
  function remplirMesCours(z: HTMLElement) {
    z.appendChild(el('p', null, T('mesCours.intro')));
    const act = el('div', 'ula-actions');
    act.appendChild(bouton(T('sources.proposer'), null, proposerSources));
    z.appendChild(act);
    const persos = coursPersonnels();
    if (!persos.length) {
      z.appendChild(el('p', 'ula-vide', T('mesCours.aucun')));
      return;
    }
    const ul = el('ul', 'ula-cartes');
    persos.forEach(function (n) {
      const li = el('li', 'ula-carte');
      const x = soumissionDuCours(n.chemin);
      if (x) li.appendChild(el('span', 'ula-etat ula-etat-' + x.etat, T('etatSoumission.' + x.etat)));
      const h = el('h3');
      h.appendChild(lien(n.nom, urlPage(n.chemin + '/generated_courses/index.html')));
      li.appendChild(h);
      const parent = n.chemin.split('/').slice(0, -1).join('/');
      li.appendChild(el('p', 'ula-cours-info', T('mesCours.rangeDans', { dossier: libelleDossier(parent) })));
      const a = el('div', 'ula-actions');
      if (!x || x.etat === 'refusee')
        a.appendChild(
          bouton(T(x ? 'mesCours.resoumettre' : 'cursus.soumettre'), 'principal', function () {
            return soumettre(n);
          }),
        );
      else
        a.appendChild(
          bouton(T('mesCours.suivi'), null, function () {
            location.hash = '#soumission=' + (x as SoumissionPublique).id;
            ouvrirDepuisAncre();
          }),
        );
      a.appendChild(
        bouton(T('cursus.ouvrirDossier'), 'discret', function () {
          return api('POST', 'ula/ouvrir', { chemin: n.chemin });
        }),
      );
      li.appendChild(a);
      ul.appendChild(li);
    });
    z.appendChild(ul);
  }

  function chargerSoumissions() {
    return api<{ soumissions?: SoumissionPublique[]; service: string }>('GET', 'ula/soumissions')
      .then(function (r) {
        soumissions = r.soumissions || [];
        const ancienne = document.getElementById('soumissions');
        const nouvelle = sectionSoumissions();
        if (ancienne && nouvelle) ancienne.replaceWith(nouvelle);
        else if (ancienne) ancienne.remove();
        else if (nouvelle) {
          const apres = document.getElementById('cursus-section');
          if (apres && apres.nextSibling) main.insertBefore(nouvelle, apres.nextSibling);
          else main.appendChild(nouvelle);
        }
        ouvrirDepuisAncre();
        suivreSoumissions();
        // L'onglet « Mes cours » montre l'état de la soumission de chaque cours
        const cat = document.getElementById('catalogue');
        if (cat && vueCatalogue === 'mes') cat.replaceWith(sectionCatalogue());
      })
      .catch(function () {});
  }

  let suiviSoumissions: ReturnType<typeof setTimeout> | undefined;
  function suivreSoumissions() {
    clearTimeout(suiviSoumissions);
    if (
      soumissions.some(function (x) {
        return ACTIFS[x.etat];
      })
    )
      suiviSoumissions = setTimeout(chargerSoumissions, 1500);
  }

  function agirSoumission(id: string, action: string) {
    return api('POST', 'ula/soumissions/' + id + '/action', { action: action }).then(function () {
      montrerCadre();
      return chargerSoumissions();
    });
  }

  function sectionSoumissions() {
    if (!soumissions.length) return null;
    const s = el('section');
    s.id = 'soumissions';
    s.appendChild(el('h2', null, T('soumissions.titre')));
    s.appendChild(el('p', 'ula-note', T('soumissions.aide')));
    soumissions.forEach(function (x) {
      s.appendChild(carteSoumission(x));
    });
    return s;
  }

  function carteSoumission(x: SoumissionPublique) {
    const d = el('details', 'ula-soumission');
    d.id = 'soumission-' + x.id;
    d.dataset.etat = x.etat;
    if (ouvertes[x.id] || ACTIFS[x.etat] || x.etat === 'suspendue' || x.cadre) d.open = true;
    d.addEventListener('toggle', function () {
      ouvertes[x.id] = d.open;
    });
    const sorte = x.type || 'cours';
    const sum = el('summary');
    sum.appendChild(el('span', 'ula-soumission-titre', x.fiche.titre));
    if (sorte !== 'cours') sum.appendChild(el('span', 'ula-sorte', T('sorte.' + sorte)));
    sum.appendChild(el('span', 'ula-etat ula-etat-' + x.etat, T('etatSoumission.' + x.etat)));
    sum.appendChild(el('span', 'ula-note', dateHeure(x.cree)));
    d.appendChild(sum);

    // Suspendue : les trois choix
    if (x.etat === 'suspendue' && x.suspension) {
      const b = el('div', 'ula-suspension');
      b.appendChild(
        el(
          'p',
          null,
          T(
            x.suspension.raison === 'python'
              ? 'soumissions.python'
              : x.suspension.raison === 'reseau'
                ? 'soumissions.reseau'
                : sorte === 'cours'
                  ? 'soumissions.suspendue'
                  : 'soumissions.suspendueListe',
          ),
        ),
      );
      const ul = el('ul');
      x.suspension.problemes.slice(0, 15).forEach(function (p) {
        ul.appendChild(el('li', null, p));
      });
      if (x.suspension.problemes.length > 15)
        ul.appendChild(el('li', null, T('soumissions.etAutres', { n: x.suspension.problemes.length - 15 })));
      b.appendChild(ul);
      const actions = el('div', 'ula-actions');
      if (x.suspension.raison === 'python') {
        const py = lien(T('soumissions.installerPython'), 'https://www.python.org/downloads/', 'ula-bouton principal');
        py.target = '_blank';
        py.rel = 'noopener';
        actions.appendChild(py);
      } else if (sorte === 'cours')
        actions.appendChild(
          bouton(T('soumissions.corrigerIa'), 'principal', function () {
            return agirSoumission(x.id, 'corriger-ia');
          }),
        );
      actions.appendChild(
        bouton(T('soumissions.reverifier'), sorte === 'cours' ? null : 'principal', function () {
          return agirSoumission(x.id, 'reverifier');
        }),
      );
      actions.appendChild(
        bouton(T('soumissions.annuler'), null, function () {
          return demander({
            titre: T('soumissions.annulerTitre'),
            texte: T('soumissions.annulerTexte'),
            ok: T('soumissions.annuler'),
          }).then(function (ok) {
            if (ok) return agirSoumission(x.id, 'annuler');
          });
        }),
      );
      b.appendChild(actions);
      d.appendChild(b);
    }
    if (x.etat === 'prete') {
      const pr = el('div', x.erreurEnvoi ? 'ula-suspension' : null);
      pr.appendChild(
        el(
          'p',
          x.erreurEnvoi ? null : 'ula-note',
          x.erreurEnvoi ? T('soumissions.erreurEnvoi', { erreur: x.erreurEnvoi }) : T('soumissions.prete'),
        ),
      );
      const ap = el('div', 'ula-actions');
      if (x.erreurEnvoi) {
        ap.appendChild(
          bouton(T('soumissions.reessayer'), 'principal', function () {
            return agirSoumission(x.id, 'envoyer');
          }),
        );
        ap.appendChild(
          bouton(T('soumissions.exporter'), null, function () {
            return agirSoumission(x.id, 'exporter');
          }),
        );
      }
      ap.appendChild(
        bouton(T('soumissions.annuler'), null, function () {
          return agirSoumission(x.id, 'annuler');
        }),
      );
      pr.appendChild(ap);
      d.appendChild(pr);
    }
    if (x.etat === 'brouillon') {
      const br = el('div', 'ula-suspension');
      br.appendChild(el('p', null, T('soumissions.brouillon')));
      const ab = el('div', 'ula-actions');
      ab.appendChild(
        bouton(T('soumissions.annuler'), null, function () {
          return agirSoumission(x.id, 'annuler');
        }),
      );
      br.appendChild(ab);
      d.appendChild(br);
    }
    if (x.distant) {
      const ds = el('div', 'ula-distant');
      ds.appendChild(el('p', null, T('soumissions.numero', { id: x.distant.id, etat: T('etatSoumission.' + x.etat) })));
      if (x.distant.analyse && x.distant.analyse.recommandation)
        ds.appendChild(
          el(
            'p',
            null,
            T('soumissions.analyse', {
              ia: x.distant.analyse.ia || '',
              recommandation: T('recommandation.' + x.distant.analyse.recommandation),
            }) + (x.distant.analyse.resume ? ' ' + x.distant.analyse.resume : ''),
          ),
        );
      if (x.distant.message)
        ds.appendChild(el('p', 'ula-message', T('soumissions.message', { message: x.distant.message })));
      if (x.distant.resultat && x.distant.resultat.titre)
        ds.appendChild(el('p', 'ula-message', T('soumissions.resultat', { titre: x.distant.resultat.titre })));
      if (x.distant.verifie)
        ds.appendChild(el('p', 'ula-note', T('soumissions.verifie', { date: dateHeure(x.distant.verifie) })));
      const ad = el('div', 'ula-actions');
      ad.appendChild(
        bouton(T('soumissions.actualiser'), null, function () {
          return agirSoumission(x.id, 'actualiser');
        }),
      );
      ds.appendChild(ad);
      d.appendChild(ds);
    }
    if (x.etat === 'correction' && x.correction) {
      const c = el('div', 'ula-suspension');
      c.appendChild(el('p', null, T('soumissions.correction')));
      if (x.correction.journal && x.correction.journal.length)
        c.appendChild(el('p', 'ula-note', x.correction.journal[x.correction.journal.length - 1]));
      d.appendChild(c);
    }

    // Étapes de la vérification
    if (x.etapes && x.etapes.length) {
      d.appendChild(el('h3', null, T('soumissions.verification')));
      const ol = el('ol', 'ula-etapes');
      x.etapes.forEach(function (e) {
        const li = el('li');
        li.dataset.etat = e.etat;
        li.appendChild(el('span', 'ula-etape-nom', e.libelle));
        li.appendChild(el('span', 'ula-note', T('etatEtape.' + e.etat)));
        if (e.detail && e.detail.length) {
          const dd = el('details');
          dd.appendChild(el('summary', null, T('soumissions.detail', { n: e.detail.length })));
          const pre = el('pre', null, e.detail.join('\n'));
          dd.appendChild(pre);
          li.appendChild(dd);
        }
        ol.appendChild(li);
      });
      d.appendChild(ol);
    }

    // Informations envoyées avec le cours
    d.appendChild(el('h3', null, T('soumissions.infos')));
    const m: Manifeste = x.manifeste || {};
    const dl = el('dl', 'ula-infos');
    function ligne(k: string, v: unknown) {
      if (v == null || v === '') return;
      dl.appendChild(el('dt', null, T(k)));
      dl.appendChild(el('dd', null, String(v)));
    }
    if (x.fiche.domaine) ligne('proposer.domaine', nomDomaine(x.fiche.domaine));
    ligne('proposer.niveau', x.fiche.niveau);
    ligne('soumettre.pseudonyme', m.pseudonyme);
    ligne('liste.dossier', x.fiche.dossier);
    ligne('liste.origine', x.fiche.origine);
    ligne('proposer.description', sorte === 'cours' ? null : x.fiche.description);
    ligne('sources.etablissement', x.fiche.etablissement);
    ligne('sources.attentes', x.fiche.attentes);
    if (m.contenu) {
      const titres = m.titres || {};
      const nomCours = function (id: string) {
        return titres[id] || id;
      };
      if (m.contenu.cours) ligne('liste.cours', m.contenu.cours.map(nomCours).join(', '));
      (m.contenu.packs || []).forEach(function (p) {
        dl.appendChild(el('dt', null, T('liste.packDossier', { dossier: p.dossier })));
        dl.appendChild(el('dd', null, p.cours.map(nomCours).join(', ')));
      });
    }
    if (sorte === 'sources')
      ligne(
        'sources.fichiers',
        (x.fichiers || [])
          .map(function (f) {
            return f.nom + ' (' + Math.max(1, Math.round(f.taille / 1024)) + ' Ko)';
          })
          .join(', '),
      );
    const dec = m.declare || {};
    ligne('soumettre.outil', dec.outil === 'other' ? T('soumettre.outilAutre') : dec.outil);
    ligne('soumettre.modele', dec.modele);
    ligne('soumettre.effort', dec.effort);
    ligne('soumettre.duree', dec.duree);
    ligne('soumettre.ressources', dec.ressources);
    ligne('soumettre.notes', dec.notes);
    ligne('soumissions.mesurees', resumeGenerations(m.generations || [], true));
    d.appendChild(dl);
    if ((m.generations || []).length) {
      const t = el('table', 'ula-generations');
      const th = el('tr');
      [
        'soumissions.colFichier',
        'soumissions.colIa',
        'soumissions.colModele',
        'soumissions.colEffort',
        'soumissions.colDuree',
        'soumissions.colRessources',
      ].forEach(function (k) {
        th.appendChild(el('th', null, T(k)));
      });
      t.appendChild(th);
      (m.generations as Generation[]).forEach(function (g) {
        const tr = el('tr');
        [g.fichier, g.fournisseur, g.modele, g.effort, duree(g.dureeMs), (g.ressources || []).join(', ')].forEach(
          function (v) {
            tr.appendChild(el('td', null, v == null ? '' : String(v)));
          },
        );
        t.appendChild(tr);
      });
      d.appendChild(t);
    }

    // Historique complet
    d.appendChild(el('h3', null, T('soumissions.historique')));
    const h = el('ol', 'ula-historique');
    x.historique
      .slice()
      .reverse()
      .forEach(function (e) {
        const li = el('li');
        li.appendChild(el('time', 'ula-note', dateHeure(e.date)));
        li.appendChild(el('span', null, ' ' + e.texte));
        h.appendChild(li);
      });
    d.appendChild(h);
    return d;
  }

  const ouvertes: Record<string, boolean> = {};
  function ouvrirDepuisAncre() {
    const m = location.hash.match(/^#soumission=([\w-]+)/);
    if (!m) return;
    const d = document.getElementById('soumission-' + decodeURIComponent(m[1])) as HTMLDetailsElement | null;
    if (!d) return;
    d.open = true;
    ouvertes[m[1]] = true;
    d.scrollIntoView({ block: 'start' });
    history.replaceState(null, '', location.pathname + location.search);
  }
  window.addEventListener('hashchange', ouvrirDepuisAncre);

  // Cadre en bas à droite : l'application installée le pose elle-même sur la fenêtre ;
  // ailleurs (navigateur, outils seuls), l'accueil le montre dans une iframe
  let cadre: HTMLIFrameElement | null = null;
  function montrerCadre() {
    if (/\bStudiesApp\//.test(navigator.userAgent) || domaineSeul) return;
    if (cadre) {
      (cadre.contentWindow as Window).location.reload();
      cadre.hidden = false;
      return;
    }
    cadre = el('iframe', 'ula-cadre');
    cadre.title = T('cadre.titre');
    cadre.src = '/_outils/ula/cadre-soumission.html';
    document.body.appendChild(cadre);
  }
  window.addEventListener('message', function (e) {
    if (!cadre || e.source !== cadre.contentWindow || !e.data || e.data.ula !== 'cadre') return;
    if (e.data.type === 'taille') {
      cadre.hidden = false;
      cadre.style.height = Math.min(Number(e.data.hauteur) || 200, window.innerHeight - 24) + 'px';
    } else if (e.data.type === 'masquer') cadre.hidden = true;
    else if (e.data.type === 'ouvrir') {
      location.hash = e.data.hash;
      ouvrirDepuisAncre();
    }
  });

  /* -- Cours installés ---------------------------------------------------------------- */

  function sectionCours(domaine: string) {
    const s = el('section');
    s.appendChild(el('h2', null, T('explorer.cours')));
    remplirCours(s, domaine);
    return s;
  }

  // Cours installés sur ce poste (d'un domaine, ou tous, rangés par domaine)
  function coursDejaDansCursus() {
    const dejaLa: Record<string, boolean> = {};
    (function p(n: NoeudCursus | null) {
      if (n && n.type === 'lien') dejaLa[n.cours as string] = true;
      ((n && n.enfants) || []).forEach(p);
    })(cursus && cursus.arbre);
    return dejaLa;
  }

  // Cours d'une liste (pack, cursus exemple) qui ne sont pas encore dans le cursus (2.14.1) :
  // un pack ou un cursus déjà rangé n'est plus proposé à l'ajout, un rangé en partie se complète
  function manquantsAuCursus(ids: string[], dejaLa: Record<string, boolean>) {
    const vus: Record<string, boolean> = {};
    return ids.filter(function (id) {
      if (vus[id] || dejaLa[id]) return false;
      vus[id] = true;
      return true;
    });
  }

  function remplirCours(s: HTMLElement, domaine: string | null) {
    const cours = etat.cours.filter(function (c) {
      return !domaine || c.domaine === domaine;
    });
    if (!cours.length) {
      s.appendChild(el('p', null, domaine ? T('explorer.aucunDomaine') : T('explorer.aucun')));
      return s;
    }
    const parDomaine: Record<string, CoursInstalle[]> = {};
    cours.forEach(function (c) {
      (parDomaine[c.domaine] = parDomaine[c.domaine] || []).push(c);
    });
    const dejaLa = coursDejaDansCursus();
    Object.keys(parDomaine).forEach(function (d) {
      if (!domaine) s.appendChild(el('h3', null, nomDomaine(d)));
      const ul = el('ul', 'ula-cartes');
      parDomaine[d].forEach(function (c) {
        const li = el('li', 'ula-carte');
        if (c.teinte) li.dataset.matiere = c.teinte;
        const h = el('h3');
        h.appendChild(c.accueil ? lien(c.titre, urlPage(c.accueil)) : document.createTextNode(c.titre));
        li.appendChild(h);
        li.appendChild(el('p', 'ula-cours-info', [c.niveau, c.origine].filter(Boolean).join(' · ')));
        if (c.description)
          li.appendChild(
            el('p', 'ula-note', c.description.length > 180 ? c.description.slice(0, 177) + '…' : c.description),
          );
        const act = el('div', 'ula-actions');
        if (etat && etat.profil) {
          if (dejaLa[c.id]) act.appendChild(el('span', 'ula-etat', T('explorer.dansCursus')));
          else
            act.appendChild(
              bouton(T('explorer.ajouter'), 'petit', function () {
                return ajouterCours(c.id, null);
              }),
            );
        }
        if (!c.accueil)
          act.appendChild(
            bouton(T('cursus.ouvrirDossier'), 'discret', function () {
              return api('POST', 'ula/ouvrir', { chemin: c.chemin });
            }),
          );
        li.appendChild(act);
        ul.appendChild(li);
      });
      s.appendChild(ul);
    });
    return s;
  }

  /* -- Catalogue en ligne ------------------------------------------------------------------ */

  // Catalogue : un seul endroit pour les cours, en deux vues. « Installés » : les cours
  // déjà sur ce poste (ouvrir, ajouter au cursus) ; « Tous les cours » : le catalogue en
  // ligne (télécharger, mettre à jour, supprimer, packs et cursus exemples).
  let vueCatalogue: string | null = null;
  function sectionCatalogue() {
    const s = el('section');
    s.id = 'catalogue';
    s.appendChild(el('h2', null, T('catalogue.titre')));
    if (etat.source) s.appendChild(el('p', 'ula-note', T('catalogue.source')));
    else s.appendChild(el('p', null, T('catalogue.intro')));
    if (!vueCatalogue) {
      try {
        vueCatalogue = localStorage.getItem('ula-vue-catalogue');
      } catch (e) {
        /* stockage indisponible */
      }
      if (vueCatalogue !== 'installes' && vueCatalogue !== 'tous' && vueCatalogue !== 'mes')
        vueCatalogue = etat.cours.length ? 'installes' : 'tous';
    }
    if (vueCatalogue === 'mes' && !etat.profil) vueCatalogue = 'tous';
    const onglets = el('div', 'ula-onglets');
    onglets.setAttribute('role', 'tablist');
    const contenu = el('div');
    contenu.setAttribute('role', 'tabpanel');
    [
      ['installes', T('catalogue.vueInstalles', { n: etat.cours.length })],
      ['tous', catalogue ? T('catalogue.vueTous', { n: catalogue.cours.length }) : T('catalogue.vueTousSans')],
    ]
      .concat(etat.profil ? [['mes', T('catalogue.vueMes', { n: coursPersonnels().length })]] : [])
      .forEach(function (o) {
        const b = el('button', 'ula-onglet', o[1]);
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', String(o[0] === vueCatalogue));
        b.addEventListener('click', function () {
          if (vueCatalogue === o[0]) return;
          vueCatalogue = o[0];
          try {
            localStorage.setItem('ula-vue-catalogue', vueCatalogue);
          } catch (e) {
            /* stockage indisponible */
          }
          s.replaceWith(sectionCatalogue());
        });
        onglets.appendChild(b);
      });
    s.appendChild(onglets);
    s.appendChild(contenu);
    if (vueCatalogue === 'installes') {
      const note = noteMisesAJour();
      if (note) contenu.appendChild(note);
      remplirCours(contenu, null);
      if (!etat.source && etat.cours.length) {
        const actMaj = el('div', 'ula-actions');
        actMaj.appendChild(bouton(T('maj.chercher'), 'discret', chercherMisesAJour));
        contenu.appendChild(actMaj);
      }
      return s;
    }
    if (vueCatalogue === 'mes') {
      remplirMesCours(contenu);
      return s;
    }
    const zone = el('div');
    contenu.appendChild(zone);
    const act = el('div', 'ula-actions');
    act.appendChild(
      bouton(T('catalogue.actualiser'), 'discret', function () {
        return chargerCatalogue(zone).then(function () {
          s.replaceWith(sectionCatalogue());
        });
      }),
    );
    contenu.appendChild(act);
    if (catalogue) rendreCatalogue(zone);
    else
      chargerCatalogue(zone).then(function () {
        if (catalogue && s.isConnected) s.replaceWith(sectionCatalogue());
      });
    return s;
  }

  function chargerCatalogue(zone: HTMLElement) {
    zone.innerHTML = '';
    zone.appendChild(el('p', 'ula-attente', T('catalogue.lecture')));
    return api<ListeCatalogue>('GET', 'ula/catalogue')
      .then(function (c) {
        catalogue = c;
        rendreCatalogue(zone);
      })
      .catch(function (e) {
        zone.innerHTML = '';
        zone.appendChild(el('p', 'ula-erreur', e.message));
      });
  }

  // Libellé de l'état d'un cours ou d'un pack du catalogue (vide : absent)
  const CLES_ETAT: Partial<Record<string, string>> = {
    installe: 'catalogue.installe',
    maj: 'catalogue.maj',
    source: 'catalogue.sourceLocale',
    partiel: 'catalogue.partiel',
  };
  function libelleEtat(e: string) {
    const cle = CLES_ETAT[e];
    return cle ? T(cle) : '';
  }

  function taille(o: number) {
    return T('catalogue.mo', {
      n: (o / 1e6).toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    });
  }

  // Packs par niveau d'étude : en tête du catalogue
  function rendreCursus(zone: HTMLElement) {
    // Appelée une fois le catalogue en ligne lu
    const enLigne = catalogue as ListeCatalogue;
    if (!enLigne.cursus || !enLigne.cursus.length) return;
    zone.appendChild(el('h3', null, T('catalogue.cursusExemples')));
    const ul = el('ul', 'ula-cartes');
    enLigne.cursus.forEach(function (c) {
      const li = el('li', 'ula-carte');
      li.appendChild(el('h3', null, T('catalogue.cursus', { titre: c.titre })));
      li.appendChild(
        el(
          'p',
          'ula-cours-info',
          [
            c.origine,
            c.packs
              .map(function (x) {
                return x.dossier;
              })
              .join(', '),
            Tn('cursus.nbCours', c.nombre),
            taille(c.taille),
          ]
            .filter(Boolean)
            .join(' · '),
        ),
      );
      if (c.description) li.appendChild(el('p', 'ula-note', c.description));
      const act = el('div', 'ula-actions');
      const idsCursus = ([] as string[]).concat.apply(
        [],
        c.packs.map(function (x) {
          return x.cours || [];
        }),
      );
      const manquantsCursus = manquantsAuCursus(idsCursus, coursDejaDansCursus());
      if (etat.profil && idsCursus.length && !manquantsCursus.length)
        act.appendChild(el('span', 'ula-etat', T('explorer.dansCursus')));
      else if (etat.profil)
        act.appendChild(
          bouton(
            manquantsCursus.length < idsCursus.length
              ? Tn('catalogue.completer', manquantsCursus.length)
              : T('explorer.ajouter'),
            'principal',
            function () {
              return demander<{ telecharger: boolean }>({
                titre: T('catalogue.cursus', { titre: c.titre }),
                texte: T('catalogue.cursusTexte', {
                  dossiers: c.packs
                    .map(function (x) {
                      return x.dossier;
                    })
                    .join(', '),
                }),
                champs: [
                  {
                    nom: 'telecharger',
                    libelle: T('profil.telecharger'),
                    case: true,
                    valeur: !(catalogue as ListeCatalogue).source,
                  },
                ],
                ok: T('cursus.ajouter'),
              }).then(function (r) {
                if (r)
                  return api<CursusApplique>('POST', 'ula/cursus/appliquer', {
                    id: c.id,
                    telecharger: r.telecharger,
                  }).then(function (x) {
                    return charger().then(function () {
                      return compteRenduCursus(x);
                    });
                  });
              });
            },
          ),
        );
      li.appendChild(act);
      ul.appendChild(li);
    });
    zone.appendChild(ul);
  }

  function rendrePacks(zone: HTMLElement) {
    // Appelée une fois le catalogue en ligne lu
    const enLigne = catalogue as ListeCatalogue;
    if (!enLigne.packs || !enLigne.packs.length) return;
    zone.appendChild(el('h3', null, T('catalogue.packs')));
    // Un bloc par pack : en-tête (état, titre, nombre de cours, taille, actions), puis
    // ses cours en grille de boutons : un cours installé s'ouvre, un cours absent se
    // télécharge au clic
    const parId: Record<string, CoursEnLigne> = {};
    enLigne.cours.forEach(function (c) {
      parId[c.id] = c;
    });
    const dejaLa = coursDejaDansCursus();
    const ul = el('ul', 'ula-blocs ula-packs ula-adaptatif');
    enLigne.packs.forEach(function (p) {
      const li = el('li', 'ula-bloc');
      li.dataset.cours = String(p.cours.length);
      const tete = el('div', 'ula-bloc-tete');
      const titres = el('div', 'ula-bloc-titres');
      if (libelleEtat(p.etat)) titres.appendChild(el('span', 'ula-etat', libelleEtat(p.etat)));
      titres.appendChild(el('h3', null, T('catalogue.pack', { titre: p.titre })));
      titres.appendChild(
        el(
          'p',
          'ula-cours-info',
          [p.origine, Tn('cursus.nbCours', p.nombre), taille(p.taille)].filter(Boolean).join(' · '),
        ),
      );
      tete.appendChild(titres);
      li.appendChild(tete);
      if (p.description) li.appendChild(el('p', 'ula-note', p.description));
      const act = el('div', 'ula-actions');
      if (!enLigne.source && p.etat !== 'installe')
        act.appendChild(
          bouton(p.etat === 'maj' ? T('catalogue.majPack') : T('catalogue.telechargerPack'), 'principal', function () {
            return installerPack(p, zone);
          }),
        );
      const manquantsPack = manquantsAuCursus(p.cours, dejaLa);
      if (etat.profil && p.cours.length && !manquantsPack.length)
        act.appendChild(el('span', 'ula-etat', T('explorer.dansCursus')));
      else if (etat.profil)
        act.appendChild(
          bouton(
            manquantsPack.length < p.cours.length
              ? Tn('catalogue.completer', manquantsPack.length)
              : T('catalogue.rangerPack'),
            p.etat === 'installe' ? 'principal' : null,
            function () {
              return rangerPack(p);
            },
          ),
        );
      if (act.childNodes.length) li.appendChild(act);
      const grille = el('ul', 'ula-boutons');
      p.cours.forEach(function (id) {
        const c: Pick<CoursEnLigne, 'id' | 'titre' | 'etat' | 'taille' | 'teinte'> = parId[id] || {
          id: id,
          titre: id,
          etat: 'absent',
          taille: 0,
        };
        const local = coursInstalle(id);
        const item = el('li', 'ula-item');
        if (etat.profil && dejaLa[id]) {
          item.classList.add('dans-cursus');
          const coche = el('span', 'ula-coche');
          coche.title = T('explorer.dansCursus');
          coche.setAttribute('aria-label', T('explorer.dansCursus'));
          item.appendChild(coche);
        }
        if (local) {
          item.appendChild(
            boutonCours({
              titre: local.titre,
              teinte: local.teinte || c.teinte,
              info: [
                c.etat === 'maj' ? T('catalogue.infoMaj') : null,
                resumeProgression(id) || (local.accueil ? T('catalogue.ouvrir') : T('cursus.infoOuvrirDossier')),
              ]
                .filter(Boolean)
                .join(' · '),
              href: local.accueil ? urlPage(local.accueil) : null,
              action: local.accueil
                ? null
                : function () {
                    return api('POST', 'ula/ouvrir', { chemin: (local as CoursInstalle).chemin });
                  },
            }),
          );
        } else {
          item.appendChild(
            boutonCours({
              titre: c.titre,
              teinte: c.teinte,
              absent: true,
              info: enLigne.source
                ? T('cursus.absentExplore')
                : T('catalogue.infoTelecharger', { taille: taille(c.taille) }),
              action: enLigne.source
                ? null
                : function () {
                    return installer(c, zone);
                  },
            }),
          );
        }
        grille.appendChild(item);
      });
      li.appendChild(grille);
      ul.appendChild(li);
    });
    zone.appendChild(ul);
    ajusterBlocs(ul);
    zone.appendChild(el('h3', null, T('catalogue.cours')));
  }

  // Télécharge les cours du pack un par un (progression globale) ; un cours en échec
  // n'arrête pas les autres, et relancer le pack ne reprend que ceux qui manquent
  function installerPack(p: PackEnLigne, zone: HTMLElement) {
    // Appelée une fois le catalogue en ligne lu
    const enLigne = catalogue as ListeCatalogue;
    const aFaire = enLigne.cours.filter(function (c) {
      return p.cours.indexOf(c.id) >= 0 && (c.etat === 'absent' || c.etat === 'maj');
    });
    const suivi = el('p', 'ula-attente');
    zone.insertBefore(suivi, zone.firstChild);
    const erreurs: string[] = [];
    let chaine: Promise<unknown> = Promise.resolve();
    aFaire.forEach(function (c, i) {
      chaine = chaine.then(function () {
        suivi.textContent = T('catalogue.packProgression', {
          titre: p.titre,
          i: i + 1,
          n: aFaire.length,
          cours: c.titre,
          taille: taille(c.taille),
        });
        return api('POST', 'ula/catalogue/installer', { id: c.id }).catch(function (e: Error) {
          erreurs.push(c.titre + ' : ' + e.message);
        });
      });
    });
    return chaine
      .then(function () {
        suivi.remove();
        return api<ListeCatalogue>('GET', 'ula/catalogue').then(function (c) {
          catalogue = c;
          return charger();
        });
      })
      .then(function () {
        if (erreurs.length)
          return demander({
            titre: T('catalogue.packIncompletTitre'),
            texte: Tn('catalogue.packIncomplet', erreurs.length, { liste: erreurs.join('\n- ') }),
            seulementOk: true,
          });
        if (etat.profil) return rangerPack(p);
      });
  }

  // Range les cours du pack dans un dossier du cursus (nom proposé : L1, L2…), sans
  // déplacer ni dupliquer ceux qui y sont déjà
  function rangerPack(p: PackEnLigne) {
    return demander({
      titre: T('catalogue.rangerTitre', { titre: p.titre }),
      texte: T('catalogue.rangerTexte', { n: p.cours.length }),
      champs: [{ nom: 'dossier', libelle: T('catalogue.dossier'), valeur: p.court || p.titre }],
      ok: T('catalogue.ranger'),
    }).then(function (r) {
      if (!r) return;
      return api<{ ajoutes: string[]; presents: string[] }>('POST', 'ula/cursus/ajouter-pack', {
        cours: p.cours,
        dossier: r.dossier,
      }).then(function (x) {
        return charger().then(function () {
          return demander({
            titre: T('catalogue.rangeTitre'),
            texte: x.presents.length
              ? T('catalogue.rangeDeja', { n: x.ajoutes.length, dossier: r.dossier, deja: x.presents.length })
              : Tn('catalogue.range', x.ajoutes.length, { dossier: r.dossier }),
            seulementOk: true,
          });
        });
      });
    });
  }

  function rendreCatalogue(zone: HTMLElement) {
    // Appelée une fois le catalogue en ligne lu
    const enLigne = catalogue as ListeCatalogue;
    zone.innerHTML = '';
    rendreCursus(zone);
    rendrePacks(zone);
    const dejaLa = coursDejaDansCursus();
    const ul = el('ul', 'ula-cartes');
    enLigne.cours.forEach(function (c) {
      const li = el('li', 'ula-carte');
      if (c.teinte) li.dataset.matiere = c.teinte;
      if (c.etat !== 'partiel' && libelleEtat(c.etat)) li.appendChild(el('span', 'ula-etat', libelleEtat(c.etat)));
      const local = etat.cours.find(function (x) {
        return x.id === c.id;
      });
      const titre = el('h3');
      titre.appendChild(
        local && local.accueil ? lien(c.titre, urlPage(local.accueil)) : document.createTextNode(c.titre),
      );
      li.appendChild(titre);
      li.appendChild(
        el(
          'p',
          'ula-cours-info',
          [nomDomaine(c.domaine), c.niveau, c.origine, taille(c.taille)].filter(Boolean).join(' · '),
        ),
      );
      if (c.description)
        li.appendChild(
          el('p', 'ula-note', c.description.length > 180 ? c.description.slice(0, 177) + '…' : c.description),
        );
      const act = el('div', 'ula-actions');
      if (local && etat.profil) {
        if (dejaLa[c.id]) act.appendChild(el('span', 'ula-etat', T('explorer.dansCursus')));
        else
          act.appendChild(
            bouton(T('explorer.ajouter'), 'petit', function () {
              return ajouterCours(c.id, null);
            }),
          );
      }
      if (!enLigne.source) {
        if (c.etat === 'absent')
          act.appendChild(
            bouton(T('catalogue.telecharger'), 'principal', function () {
              return installer(c, zone);
            }),
          );
        if (c.etat === 'maj')
          act.appendChild(
            bouton(T('catalogue.mettreAJour'), 'principal', function () {
              return installer(c, zone);
            }),
          );
        if (c.etat === 'installe' || c.etat === 'maj')
          act.appendChild(
            bouton(T('catalogue.supprimer'), 'discret', function () {
              return demander({
                titre: T('catalogue.supprimerTitre', { titre: c.titre }),
                texte: T('catalogue.supprimerTexte'),
                ok: T('catalogue.supprimer'),
              }).then(function (r) {
                if (r)
                  return api('POST', 'ula/catalogue/supprimer', { id: c.id }).then(function () {
                    return charger();
                  });
              });
            }),
          );
      }
      li.appendChild(act);
      ul.appendChild(li);
    });
    zone.appendChild(ul);
    zone.appendChild(
      el(
        'p',
        'ula-note',
        T('catalogue.date', {
          date: new Date(enLigne.genere as string).toLocaleDateString(locale(), {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }),
        }),
      ),
    );
  }

  function installer(c: Pick<CoursEnLigne, 'id' | 'titre'>, zone: HTMLElement) {
    const p = el('p', 'ula-attente', T('catalogue.telechargement', { titre: c.titre }));
    zone.insertBefore(p, zone.firstChild);
    return api('POST', 'ula/catalogue/installer', { id: c.id })
      .then(function () {
        return charger().then(function (): unknown {
          if (
            etat.profil &&
            !(function trouve(n: NoeudCursus | null): boolean | null {
              return n && ((n.type === 'lien' && n.cours === c.id) || (n.enfants || []).some(trouve));
            })(cursus.arbre)
          ) {
            return ajouterCours(c.id, null);
          }
        });
      })
      .catch(function (e) {
        p.remove();
        throw e;
      });
  }

  /* -- Outils ------------------------------------------------------------------------- */

  // « Mon suivi » (page du TODO.md) sert au développement de l'application : l'outil
  // n'est que dans le dépôt ula, ni dans l'application installée ni dans le dépôt
  // public. Ses liens n'apparaissent que si la page existe.
  const SUIVI = '/_outils/todo/index.html';
  let suiviConnu: Promise<boolean> | null = null;
  function suiviPresent() {
    if (!suiviConnu) {
      suiviConnu = fetch(SUIVI, { method: 'HEAD', cache: 'no-store' })
        .then(function (r) {
          return r.ok;
        })
        .catch(function () {
          return false;
        });
    }
    return suiviConnu;
  }

  function sectionOutils() {
    const s = el('section');
    s.appendChild(el('h2', null, T('outils.titre')));
    const ol = el('ol', 'chapitres');
    [
      ['/_outils/quiz/portail.html', 'outils.revisions'],
      [SUIVI, 'outils.suivi'],
      ['/_outils/environnements/c.html', 'outils.c'],
      ['/_outils/environnements/python.html', 'outils.python'],
      ['/_outils/quiz/demo.html', 'outils.quizDemo'],
      ['/_outils/atelier/demo.html', 'outils.atelierDemo'],
    ].forEach(function (x) {
      const li = el('li');
      // « Mon suivi » : seulement là où l'outil existe (dépôt ula)
      if (x[0] === SUIVI) {
        li.hidden = true;
        suiviPresent().then(function (oui: boolean) {
          li.hidden = !oui;
        });
      }
      const a = lien('', x[0], 'chapitre');
      a.appendChild(el('span', 'chapitre-num'));
      const t = el('span');
      t.appendChild(el('span', 'chapitre-titre', T(x[1])));
      t.appendChild(el('span', 'chapitre-resume', T(x[1] + 'Aide')));
      a.appendChild(t);
      li.appendChild(a);
      ol.appendChild(li);
    });
    s.appendChild(ol);
    return s;
  }

  /* -- Textes fixes de la page, changement de langue ------------------------------ */

  function textesPage() {
    document.documentElement.lang = langue();
    if (!domaineSeul) {
      document.title = T('page.titre');
      (document.getElementById('chapeau') as HTMLElement).textContent = T('page.chapeau');
    }
    const attente = document.getElementById('attente');
    if (attente) attente.textContent = T('page.attente');
    const pied = document.querySelector('.pied');
    if (pied) {
      const liens = pied.querySelectorAll('a');
      if (liens[0]) liens[0].textContent = T('page.revisions');
      if (liens[1]) liens[1].textContent = T('page.suivi');
      const piedSuivi = pied.querySelector<HTMLElement>('.pied-suivi');
      if (piedSuivi)
        suiviPresent().then(function (oui: boolean) {
          (piedSuivi as HTMLElement).hidden = !oui;
        });
    }
  }

  document.addEventListener('ula:langue', function () {
    textesPage();
    if (etat) rendre();
  });

  // Aides partagées avec la section des soumissions reçues (admin-soumissions.js)
  window.ULA_ACCUEIL = {
    el: el,
    bouton: bouton,
    T: T,
    api: api,
    demander: demander,
    afficherErreur: afficherErreur,
    dateHeure: dateHeure,
    duree: duree,
    resumeGenerations: resumeGenerations,
    nomDomaine: nomDomaine,
  };

  textesPage();
  charger();
})();
