/* ==========================================================================
   Atelier · vue « chronogramme » (interface)
   --------------------------------------------------------------------------
   Grille : une ligne par processus, une colonne par unité de temps. Choisir
   un état dans la palette, puis cliquer ou glisser sur les cases pour les
   peindre ; la gomme les vide ; recliquer une case dans le même état la
   vide aussi. Le nom d'une ligne se modifie en cliquant dessus.
   Avec l'option niveaux, chaque ligne est dessinée comme un signal : un
   palier par case à la hauteur de son niveau, un front vertical entre deux
   cases de niveaux différents, le repère de l'état (marques) sur l'impulsion ;
   graduations remplace les instants par les bits à coder.
   ========================================================================== */
(function (A: Atelier) {
  'use strict';

  const N = A.noyau,
    el = N.el,
    tr = A.tr;

  // Nom d'un état : les trois états par défaut (editeurs/chronogramme.js) suivent la langue
  const ETATS_EN: Record<string, string> = { Exécution: 'Running', Prêt: 'Ready', Bloqué: 'Blocked' };
  function libelleEtat(t: string): string {
    return A.langue() === 'en' && ETATS_EN[t] ? ETATS_EN[t] : t;
  }

  function classeEtat(m: ModeleChronogramme, code: string): string {
    const i = m.etats.findIndex(function (e) {
      return e.code === code;
    });
    return i < 0 ? '' : 'etat-' + Math.min(i, 5);
  }

  function pasDe(m: ModeleChronogramme): number {
    return A.editeurs.chronogramme.pasDe(m);
  }
  function niveauDe(o: OptionsChronogramme | undefined, code: string | null): number | null {
    return A.editeurs.chronogramme.niveauDe(o, code);
  }

  // Hauteur d'un niveau dans la case, en % depuis le haut : 1 en haut, 0 au milieu, -1 en bas
  function hauteur(niv: number): number {
    return 50 - 26 * niv;
  }

  // Contenu d'une case : couleur de l'état, ou, en tracé de signal, palier, front et repère
  function remplirCase(
    td: HTMLElement,
    m: ModeleChronogramme,
    l: LigneChronogramme,
    k: number,
    o: OptionsChronogramme | undefined,
  ) {
    const c = l.cases[k];
    const repere = td.classList.contains('repere');
    if (!(o && o.niveaux)) {
      td.className = 'chrono-case ' + (c ? classeEtat(m, c) : 'vide') + (repere ? ' repere' : '');
      return;
    }
    td.className = 'chrono-case signal' + (c ? ' peinte' : ' vide') + (repere ? ' repere' : '');
    td.innerHTML = '';
    const niv = niveauDe(o, c);
    if (niv == null) return;
    const y = hauteur(niv);
    td.style.setProperty('--y', y + '%');
    td.appendChild(el('span', 'chrono-palier'));
    const prec = k > 0 ? niveauDe(o, l.cases[k - 1]) : null;
    if (prec != null && prec !== niv) {
      const y0 = hauteur(prec);
      const f = el('span', 'chrono-front');
      f.style.setProperty('--y0', Math.min(y, y0) + '%');
      f.style.setProperty('--h', Math.abs(y - y0) + '%');
      td.appendChild(f);
    }
    const marque = c && o.marques && o.marques[c];
    if (marque) td.appendChild(el('span', 'chrono-marque ' + (niv < 0 ? 'dessous' : 'dessus'), marque));
  }
  function nbCases(m: ModeleChronogramme): number {
    return Math.round((m.fin - m.debut) / pasDe(m));
  }

  // Largeur d'une case, en rem : 1,9 jusqu'à 25 cases ; au-delà, les cases rétrécissent pour que la
  // grille tienne dans la colonne d'un quiz (48rem), sans descendre sous 0,8 (elle défile alors).
  // Au-delà de 120 cases (un Gantt sur 336 jours), elles ne se visent plus à la souris : la grille
  // tient quand même, dense, et se remplit par la vue texte
  function plancher(n: number): number {
    return n > 120 ? 0.08 : 0.8;
  }
  function largeurCase(n: number): number {
    return Math.max(plancher(n), Math.min(1.9, Math.floor(4800 / n) / 100));
  }

  // Une graduation toutes les « saut » cases : assez espacées pour ne pas se chevaucher (une colonne
  // de 1,9rem loge trois chiffres), et sur des valeurs rondes (0, 200, 400… plutôt que 0, 150, 300…)
  function sautDe(m: ModeleChronogramme, largeur: number): number {
    const long = Math.max(String(m.debut).length, String(m.fin).length),
      pas = pasDe(m);
    let saut = Math.max(1, Math.ceil((long * 0.48 + 0.3) / largeur));
    function ronde(v: number) {
      const f = v / Math.pow(10, Math.floor(Math.log10(v) + 1e-9));
      return [1, 2, 5].some(function (x) {
        return Math.abs(f - x) < 1e-6;
      });
    }
    while (saut > 1 && !ronde(saut * pas)) saut++;
    return saut;
  }

  function grille(
    m: ModeleChronogramme,
    avecCases: { nom(l: LigneChronogramme, i: number): Node } | null,
    o: OptionsChronogramme | undefined,
  ): HTMLTableElement {
    const signal = Boolean(o && o.niveaux);
    const t = el('table', 'chrono-grille' + (signal ? ' signal' : '') + (nbCases(m) > 120 ? ' dense' : ''));
    const etiquettes = A.editeurs.chronogramme.graduationsDe(o, nbCases(m));
    const tete = el('thead'),
      rangee = el('tr');
    const pas = pasDe(m),
      n = nbCases(m),
      largeur = largeurCase(n),
      saut = sautDe(m, largeur);
    if (largeur < 1.9) t.style.setProperty('--chrono-case', largeur + 'rem');
    rangee.appendChild(el('th', 'chrono-coin'));
    // Une graduation plus large que sa colonne déborde sur la suivante, laissée vide, sans l'élargir
    function graduation(classe: string, k: number, valeur: number) {
      const th = el('th', classe, saut > 1 ? null : String(valeur));
      if (saut > 1 && k % saut === 0) th.appendChild(el('span', 'chrono-graduation', String(valeur)));
      return th;
    }
    if (etiquettes) {
      etiquettes.forEach(function (e) {
        rangee.appendChild(el('th', 'chrono-temps centre', e));
      });
      rangee.appendChild(el('th', 'chrono-temps fin'));
    } else {
      for (let k = 0; k < n; k++) rangee.appendChild(graduation('chrono-temps', k, m.debut + k * pas));
      rangee.appendChild(graduation('chrono-temps fin', n, m.fin));
    }
    tete.appendChild(rangee);
    t.appendChild(tete);
    const corps = el('tbody');
    m.lignes.forEach(function (l, i) {
      const r = el('tr');
      r.setAttribute('data-nom', l.nom);
      const th = el('th', 'chrono-nom');
      th.appendChild(avecCases ? avecCases.nom(l, i) : document.createTextNode(l.nom));
      r.appendChild(th);
      l.cases.forEach(function (c, k) {
        const td = el('td', 'chrono-case' + (saut > 1 && k % saut === 0 && !etiquettes ? ' repere' : ''));
        remplirCase(td, m, l, k, o);
        td.setAttribute('data-case', i + ':' + k);
        const etat = c
          ? libelleEtat(
              (
                m.etats.find(function (e) {
                  return e.code === c;
                }) || ({} as EtatChronogramme)
              ).libelle,
            )
          : '';
        td.title = tr(
          l.nom + ', de ' + (m.debut + k * pas) + ' à ' + (m.debut + (k + 1) * pas) + (c ? ' : ' + etat : ''),
          l.nom + ', from ' + (m.debut + k * pas) + ' to ' + (m.debut + (k + 1) * pas) + (c ? ': ' + etat : ''),
        );
        r.appendChild(td);
      });
      r.appendChild(el('td', 'chrono-marge'));
      corps.appendChild(r);
    });
    t.appendChild(corps);
    return t;
  }

  // Pastille d'un état : sa couleur, ou, en tracé de signal, un petit palier à sa hauteur
  function pastille(m: ModeleChronogramme, code: string, o: OptionsChronogramme | undefined): HTMLSpanElement {
    if (!(o && o.niveaux) || !code) return el('span', 'chrono-pastille ' + (code ? classeEtat(m, code) : 'gomme'));
    const p = el('span', 'chrono-pastille signal');
    p.style.setProperty('--y', hauteur(niveauDe(o, code)!) + '%');
    return p;
  }

  function legende(m: ModeleChronogramme, o: OptionsChronogramme | undefined): HTMLDivElement {
    const d = el('div', 'chrono-legende');
    m.etats.forEach(function (e) {
      const x = el('span', 'chrono-etiquette');
      x.appendChild(pastille(m, e.code, o));
      x.appendChild(el('span', null, libelleEtat(e.libelle) + ' (' + e.code + ')'));
      d.appendChild(x);
    });
    return d;
  }

  function creer(
    conteneur: HTMLElement,
    ctx: ContexteVue<ModeleChronogramme, OptionsChronogramme>,
  ): InstanceVue<ModeleChronogramme> {
    let m: ModeleChronogramme = null!;
    const ro = ctx.lectureSeule;
    let derniers: SurlignageVue[] | null = null,
      pinceau: string | null = null,
      peinture: { valeur: string | null; derniere: number[] } | null = null;
    const o = ctx.options || {};
    const racine = el('div', 'atelier-chrono' + (ro ? ' lecture' : ''));
    const palette = el('div', 'chrono-palette');
    const zone = el('div', 'chrono-zone');
    racine.appendChild(palette);
    racine.appendChild(zone);
    conteneur.appendChild(racine);

    function dessinerPalette() {
      palette.innerHTML = '';
      if (!m) return;
      if (ro) {
        palette.appendChild(legende(m, o));
        return;
      }
      if (
        pinceau === null ||
        (!m.etats.some(function (e) {
          return e.code === pinceau;
        }) &&
          pinceau !== '')
      )
        pinceau = m.etats[0] ? m.etats[0].code : '';
      m.etats.concat([{ code: '', libelle: tr('Gomme', 'Eraser') }]).forEach(function (e) {
        const b = el('button', 'chrono-pinceau' + (pinceau === e.code ? ' actif' : ''));
        b.type = 'button';
        b.appendChild(pastille(m, e.code, o));
        b.appendChild(el('span', null, libelleEtat(e.libelle)));
        b.setAttribute('aria-pressed', pinceau === e.code ? 'true' : 'false');
        b.addEventListener('click', function () {
          pinceau = e.code;
          dessinerPalette();
        });
        palette.appendChild(b);
      });
    }

    // Une grille plus large que la zone : ses cases rétrécissent pour tenir, jusqu'au plancher
    function ajusterLargeur() {
      const t = zone.querySelector<HTMLElement>('.chrono-grille')!,
        td = t && t.querySelector('.chrono-case');
      const dispo = zone.clientWidth;
      if (!td || !dispo || t.scrollWidth <= dispo) return;
      const n = nbCases(m),
        w = td.getBoundingClientRect().width;
      const autre = t.getBoundingClientRect().width - n * w;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      t.style.setProperty(
        '--chrono-case',
        Math.max(plancher(n), Math.floor(((dispo - autre - 2) / n / rem) * 100) / 100) + 'rem',
      );
    }

    function dessiner() {
      zone.innerHTML = '';
      if (!m) return;
      if (!m.lignes.length)
        zone.appendChild(
          el(
            'p',
            'chrono-vide',
            tr(
              ro ? 'Aucune ligne.' : 'Aucune ligne : « + Ligne » pour commencer.',
              ro ? 'No line.' : 'No line: “+ Line” to start.',
            ),
          ),
        );
      else
        zone.appendChild(
          grille(
            m,
            ro
              ? null
              : {
                  nom: function (l, i) {
                    const b = N.bouton(
                      l.nom,
                      'chrono-bouton-nom',
                      function (e) {
                        editerLigne(i, e);
                      },
                      tr('Renommer ou supprimer « ' + l.nom + ' »', 'Rename or delete “' + l.nom + '”'),
                    );
                    return b;
                  },
                },
            o,
          ),
        );
      if (derniers) appliquer(derniers);
      requestAnimationFrame(ajusterLargeur);
    }

    // Peinture au glisser
    zone.addEventListener('pointerdown', function (e) {
      const td = (e.target as Element).closest && (e.target as Element).closest<HTMLElement>('[data-case]');
      if (!td) return;
      if (ctx.surClicElement) {
        const r = td.closest('tr')!;
        ctx.surClicElement(r.getAttribute('data-nom')!, e);
      }
      if (ro) return;
      e.preventDefault();
      const p = td.getAttribute('data-case')!.split(':').map(Number);
      const actuel = m.lignes[p[0]].cases[p[1]];
      peinture = { valeur: actuel === pinceau ? null : pinceau || null, derniere: p };
      peindre(td);
      zone.setPointerCapture(e.pointerId);
    });
    zone.addEventListener('pointermove', function (e) {
      if (!peinture) return;
      const sous = document.elementFromPoint(e.clientX, e.clientY);
      const td = sous && sous.closest && sous.closest<HTMLElement>('[data-case]');
      if (td && zone.contains(td)) peindreJusque(td);
    });
    function finir() {
      if (peinture) {
        peinture = null;
        ctx.modifie(m, true);
      }
    }
    zone.addEventListener('pointerup', finir);
    zone.addEventListener('pointercancel', finir);
    // Un glissé rapide saute des cases : on remplit celles qu'il a franchies sur la même ligne
    function peindreJusque(td: HTMLElement) {
      const p = td.getAttribute('data-case')!.split(':').map(Number),
        d = peinture!.derniere;
      if (d[0] === p[0]) {
        for (let k = d[1], sens = p[1] > d[1] ? 1 : -1; k !== p[1]; k += sens) {
          const c = zone.querySelector<HTMLElement>('[data-case="' + p[0] + ':' + k + '"]');
          if (c) peindre(c);
        }
      }
      peindre(td);
      peinture!.derniere = p;
    }
    function peindre(td: HTMLElement) {
      const p = td.getAttribute('data-case')!.split(':').map(Number);
      if (m.lignes[p[0]].cases[p[1]] === peinture!.valeur) return;
      const l = m.lignes[p[0]];
      l.cases[p[1]] = peinture!.valeur;
      remplirCase(td, m, l, p[1], o);
      // En tracé de signal, le front de la case suivante change aussi
      const suivante = td.nextElementSibling as HTMLElement | null;
      if (o.niveaux && suivante && suivante.hasAttribute('data-case')) remplirCase(suivante, m, l, p[1] + 1, o);
      ctx.modifie(m, false);
    }

    function editerLigne(i: number, e?: MouseEvent) {
      const l = m.lignes[i];
      A.formulaire.ouvrir<{ nom: string }>(racine, {
        x: (e && e.clientX ? e.clientX + 8 : null) as number,
        y: (e && e.clientY ? e.clientY + 8 : null) as number,
        titre: tr('Ligne', 'Line'),
        champs: [{ nom: 'nom', libelle: tr('Nom', 'Name'), valeur: l.nom }],
        actions: [
          {
            libelle: tr('↑ Monter', '↑ Move up'),
            action: function () {
              bouger(i, -1);
            },
          },
          {
            libelle: tr('↓ Descendre', '↓ Move down'),
            action: function () {
              bouger(i, 1);
            },
          },
        ],
        surValider: function (v) {
          if (!v.nom.trim()) return tr('Le nom est obligatoire.', 'The name is required.');
          l.nom = v.nom.trim().replace(/:/g, '');
          dessiner();
          ctx.modifie(m, true);
        },
        surSupprimer: function () {
          m.lignes.splice(i, 1);
          dessiner();
          ctx.modifie(m, true);
        },
      });
    }
    function bouger(i: number, sens: number) {
      const j = i + sens;
      if (j < 0 || j >= m.lignes.length) return;
      A.formulaire.fermer(false);
      const t = m.lignes[i];
      m.lignes[i] = m.lignes[j];
      m.lignes[j] = t;
      dessiner();
      ctx.modifie(m, true);
    }
    function reglerTemps() {
      A.formulaire.ouvrir<{ debut: string; fin: string; pas: string }>(racine, {
        titre: tr('Intervalle de temps', 'Time interval'),
        champs: [
          { nom: 'debut', libelle: tr('Début', 'Start'), valeur: String(m.debut) },
          { nom: 'fin', libelle: tr('Fin', 'End'), valeur: String(m.fin) },
          { nom: 'pas', libelle: tr("Durée d'une case", 'Cell duration'), valeur: String(pasDe(m)) },
        ],
        surValider: function (v) {
          const d = Number(v.debut),
            f = Number(v.fin),
            p = Number(v.pas),
            ancien = pasDe(m);
          if (!Number.isInteger(d) || !Number.isInteger(f) || f <= d)
            return tr('Début et fin : des entiers croissants.', 'Start and end: increasing integers.');
          if (!Number.isInteger(p) || p < 1 || (f - d) % p)
            return tr(
              "La durée d'une case est un entier qui divise l'intervalle.",
              'The cell duration is an integer that divides the interval.',
            );
          if ((f - d) / p > 120) return '120 cases au plus.';
          // Chaque nouvelle case reprend l'état qu'avait la ligne à son premier instant
          m.lignes.forEach(function (l) {
            const c: (string | null)[] = [];
            for (let t = d; t < f; t += p)
              c.push(t >= m.debut && t < m.fin ? l.cases[Math.floor((t - m.debut) / ancien)] : null);
            l.cases = c;
          });
          m.debut = d;
          m.fin = f;
          m.pas = p;
          dessiner();
          ctx.modifie(m, true);
        },
      });
    }
    function appliquer(lst: SurlignageVue[]) {
      zone.querySelectorAll('.surligne').forEach(function (e) {
        e.className = e.className.replace(/\s*surligne(-\S+)?/g, '');
      });
      lst.forEach(function (s) {
        zone.querySelectorAll('tr[data-nom]').forEach(function (r) {
          if (r.getAttribute('data-nom')!.toLowerCase() === String(s.cible || '').toLowerCase())
            r.classList.add('surligne', 'surligne-' + (s.classe || 'info'));
        });
      });
    }

    return {
      afficher: function (modele) {
        m = modele;
        dessinerPalette();
        dessiner();
      },
      outils: function () {
        if (ro) return [];
        return [
          N.bouton(
            tr('+ Ligne', '+ Line'),
            'petit',
            function () {
              let i = m.lignes.length + 1;
              while (
                m.lignes.some(function (l) {
                  return l.nom === 'P' + i;
                })
              )
                i++;
              const c = [];
              for (let k = nbCases(m); k > 0; k--) c.push(null);
              m.lignes.push({ nom: 'P' + i, cases: c });
              dessiner();
              ctx.modifie(m, true);
            },
            tr('Ajouter une ligne', 'Add a line'),
          ),
          N.bouton(
            tr('Temps…', 'Time…'),
            'petit',
            reglerTemps,
            tr("Régler l'intervalle de temps", 'Set the time interval'),
          ),
        ];
      },
      surligner: function (lst) {
        derniers = lst;
        appliquer(lst);
      },
      effacerSurlignage: function () {
        derniers = null;
        appliquer([]);
      },
      focus: function () {
        const b = palette.querySelector('button');
        if (b) b.focus();
      },
    };
  }

  function statique(modele: ModeleChronogramme, options?: OptionsChronogramme): Element {
    const d = el('div', 'atelier-chrono lecture');
    d.appendChild(legende(modele, options));
    const z = el('div', 'chrono-zone');
    z.appendChild(grille(modele, null, options));
    d.appendChild(z);
    return d;
  }

  A.vues.chronogramme = {
    creer: creer,
    statique: statique,
    get libelleVue() {
      return A.tr('Grille', 'Grid');
    },
  };
})(window.Atelier as Atelier);
