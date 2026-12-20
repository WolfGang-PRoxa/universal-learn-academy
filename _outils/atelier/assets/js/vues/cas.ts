/* ==========================================================================
   Atelier · vue « cas » : diagramme de cas d'utilisation UML (interface)
   --------------------------------------------------------------------------
   Acteurs en bonhomme (rectangle « actor » s'ils ne sont pas humains), cas en
   ellipses, frontière du système autour des cas. Premier placement en
   colonnes : acteurs principaux à gauche, cas au centre, acteurs secondaires
   à droite. Édition : double-clic sur le fond (nouveau cas) ou sur un
   élément, « + Acteur », « + Cas », mode « Relier ». Le lien entre deux cas
   demande sa nature : include, extend ou généralisation.
   ========================================================================== */
(function (A: Atelier) {
  'use strict';

  const N = A.noyau,
    G = A.geometrie,
    tr = A.tr;
  const LARGEUR_LIGNE = 22,
    H_LIGNE = 16,
    H_BONHOMME = 42;

  // Coupe un nom sur des espaces, en lignes d'environ LARGEUR_LIGNE caractères
  function lignesNom(nom: string): string[] {
    const lignes = [];
    let cour = '';
    String(nom)
      .split(/\s+/)
      .forEach(function (mot) {
        if (cour && (cour + ' ' + mot).length > LARGEUR_LIGNE) {
          lignes.push(cour);
          cour = mot;
        } else cour = cour ? cour + ' ' + mot : mot;
      });
    if (cour) lignes.push(cour);
    return lignes;
  }
  function largeurLignes(lignes: string[], graisse: number): number {
    return Math.max.apply(
      null,
      lignes.map(function (l) {
        return N.largeurTexte(l, N.police('--police-texte', 13, graisse));
      }),
    );
  }

  // Taille de la boîte d'un élément ; x et y sont son coin supérieur gauche
  function tailleCas(c: ElementCas): TailleCas {
    const lignes = lignesNom(c.nom);
    return {
      l: Math.max(120, Math.ceil(largeurLignes(lignes, 600) * 1.3) + 28),
      h: Math.max(52, lignes.length * H_LIGNE + 30),
      lignes: lignes,
    };
  }
  function tailleActeur(a: ActeurCas): TailleCas {
    const lignes = lignesNom(a.nom);
    const l = Math.max(a.genre === 'systeme' ? 100 : 70, Math.ceil(largeurLignes(lignes, 600)) + 16);
    return {
      l: l,
      h: a.genre === 'systeme' ? 26 + lignes.length * H_LIGNE + 12 : H_BONHOMME + lignes.length * H_LIGNE + 6,
      lignes: lignes,
    };
  }
  function boite(m: ModeleCas, nom: string): BoiteCas | null {
    const c = m.cas.find(function (x) {
      return x.nom === nom;
    });
    if (c) {
      const t = tailleCas(c);
      return { x: c.x || 0, y: c.y || 0, l: t.l, h: t.h, ellipse: true };
    }
    const a = m.acteurs.find(function (x) {
      return x.nom === nom;
    });
    if (!a) return null;
    const u = tailleActeur(a),
      r: BoiteCas = { x: a.x || 0, y: a.y || 0, l: u.l, h: u.h, ellipse: false };
    // Les traits visent le bonhomme, pas la boîte qui englobe aussi son nom
    if (a.genre !== 'systeme') r.corps = { x: r.x + r.l / 2 - 13, y: r.y, l: 26, h: H_BONHOMME };
    return r;
  }
  function centre(b: BoiteCas): Point {
    const r = b.corps || b;
    return { x: r.x + r.l / 2, y: r.y + r.h / 2 };
  }
  // Point du bord d'une boîte (ellipse ou rectangle) sur la droite qui va vers (px, py)
  function bord(b: BoiteCas, px: number, py: number): Point {
    const c = centre(b);
    if (!b.ellipse) return G.bordRect(b.corps || b, px, py);
    const dx = px - c.x,
      dy = py - c.y,
      k = Math.sqrt((dx * dx) / ((b.l * b.l) / 4) + (dy * dy) / ((b.h * b.h) / 4)) || 1;
    return { x: c.x + dx / k, y: c.y + dy / k };
  }

  /* Placement ------------------------------------------------------------------- */

  function secondaire(m: ModeleCas, a: ActeurCas): boolean {
    const liens = m.liens.filter(function (l) {
      return l.type === 'association' && l.a === a.nom;
    });
    return (
      liens.length > 0 &&
      liens.every(function (l) {
        return N.cle(l.etiquette) === 'secondaire';
      })
    );
  }
  function empiler<T extends ElementCas>(
    elements: T[],
    taille: (e: T) => { l: number; h: number },
    x: number,
    largeur: number,
    ecart: number,
    y0: number,
  ): number {
    let y = y0;
    elements.forEach(function (e) {
      const t = taille(e);
      e.x = x + (largeur - t.l) / 2;
      e.y = y;
      y += t.h + ecart;
    });
    return y - ecart;
  }

  // Colonnes : acteurs principaux, cas de premier rang, cas inclus ou étendus, acteurs secondaires
  function colonnes(m: ModeleCas) {
    const ordreCas: Record<string, number> = {};
    m.liens.forEach(function (l, i) {
      if (l.type === 'association' && ordreCas[l.b] == null) ordreCas[l.b] = i;
    });
    const seconds = new Set<string>();
    m.liens.forEach(function (l) {
      if (l.type === 'include') seconds.add(l.b);
      if (l.type === 'extend' || l.type === 'generalisation') seconds.add(l.a);
    });
    const rang = function (c: ElementCas) {
      return ordreCas[c.nom] == null ? 1e6 : ordreCas[c.nom];
    };
    const cas = m.cas.slice().sort(function (x, y) {
      return rang(x) - rang(y);
    });
    let col1 = cas.filter(function (c) {
        return !seconds.has(c.nom);
      }),
      col2 = cas.filter(function (c) {
        return seconds.has(c.nom);
      });
    if (!col1.length) {
      col1 = col2;
      col2 = [];
    }
    const gauche = m.acteurs.filter(function (a) {
        return !secondaire(m, a);
      }),
      droite = m.acteurs.filter(function (a) {
        return secondaire(m, a);
      });
    const lGauche = gauche.length
      ? Math.max.apply(
          null,
          gauche.map(function (a) {
            return tailleActeur(a).l;
          }),
        )
      : 0;
    const l1 = col1.length
      ? Math.max.apply(
          null,
          col1.map(function (c) {
            return tailleCas(c).l;
          }),
        )
      : 0;
    const l2 = col2.length
      ? Math.max.apply(
          null,
          col2.map(function (c) {
            return tailleCas(c).l;
          }),
        )
      : 0;
    const x1 = 20 + lGauche + (gauche.length ? 90 : 0);
    const x2 = x1 + l1 + (col2.length ? 110 : 0);
    const x3 = x2 + l2 + 90;
    const bas1 = empiler(col1, tailleCas, x1, l1, 22, 60);
    const h2 = col2.reduce(function (s, c) {
      return s + tailleCas(c).h + 22;
    }, -22);
    empiler(col2, tailleCas, x2, l2, 22, 60 + Math.max(0, (bas1 - 60 - h2) / 2));
    (
      [
        [gauche, 20],
        [droite, x3],
      ] as [ActeurCas[], number][]
    ).forEach(function (c) {
      const h = c[0].reduce(function (s, a) {
        return s + tailleActeur(a).h + 50;
      }, -50);
      const lc = c[0].length
        ? Math.max.apply(
            null,
            c[0].map(function (a) {
              return tailleActeur(a).l;
            }),
          )
        : 0;
      empiler(c[0], tailleActeur, c[1], lc, 50, Math.max(40, 60 + (bas1 - 60 - h) / 2));
    });
    (m.acteurs as ElementCas[]).concat(m.cas).forEach(function (e) {
      e.x = A.disposition.aligner(e.x!);
      e.y = A.disposition.aligner(e.y!);
    });
  }

  function placer(m: ModeleCas, tout: boolean): boolean {
    const elements = (m.acteurs as ElementCas[]).concat(m.cas);
    const manquants = elements.filter(function (e) {
      return e.x == null || e.y == null;
    });
    if (!tout && !manquants.length) return false;
    if (tout || manquants.length === elements.length) {
      colonnes(m);
      return true;
    }
    const noeuds = elements.map(function (e) {
      const b = boite(m, e.nom)!;
      return { id: e.nom, l: b.l, h: b.h, x: e.x, y: e.y, e: e };
    });
    A.disposition.placer(
      noeuds,
      m.liens.map(function (l) {
        return { a: l.a, b: l.b };
      }),
      { ecart: 60 },
    );
    noeuds.forEach(function (n) {
      n.e.x = n.x;
      n.e.y = n.y;
    });
    return true;
  }

  /* Dessin ----------------------------------------------------------------------- */

  function cadreSysteme(m: ModeleCas): Boite | null {
    if (!m.systeme || !m.cas.length) return null;
    const bs = m.cas.map(function (c) {
      return boite(m, c.nom)!;
    });
    const x0 =
        Math.min.apply(
          null,
          bs.map(function (b) {
            return b.x;
          }),
        ) - 26,
      y0 =
        Math.min.apply(
          null,
          bs.map(function (b) {
            return b.y;
          }),
        ) - 44;
    const x1 =
        Math.max.apply(
          null,
          bs.map(function (b) {
            return b.x + b.l;
          }),
        ) + 26,
      y1 =
        Math.max.apply(
          null,
          bs.map(function (b) {
            return b.y + b.h;
          }),
        ) + 22;
    return { x: x0, y: y0, l: x1 - x0, h: y1 - y0 };
  }

  function dessiner(g: SVGGElement, m: ModeleCas, avecId: boolean) {
    const cadre = cadreSysteme(m);
    if (cadre) {
      N.svg('rect', { x: cadre.x, y: cadre.y, width: cadre.l, height: cadre.h, rx: 3, class: 'cv-systeme' }, g);
      N.texteSvg(g, cadre.x + 12, cadre.y + 22, m.systeme, 'cv-nom-systeme');
    }
    const gLiens = N.svg('g', { class: 'cv-liens' }, g);
    m.liens.forEach(function (l, i) {
      const ba = boite(m, l.a),
        bb = boite(m, l.b);
      if (!ba || !bb) return;
      const ca = centre(ba),
        cb = centre(bb),
        debut = bord(ba, cb.x, cb.y),
        fin = bord(bb, ca.x, ca.y);
      if (l.a === l.b) return;
      const grp = N.svg(
        'g',
        { class: 'cv-lien-cas', 'data-lien': avecId ? String(i) : null, 'data-arc': l.a + '--' + l.b },
        gLiens,
      );
      const d = 'M' + debut.x.toFixed(1) + ' ' + debut.y.toFixed(1) + ' L' + fin.x.toFixed(1) + ' ' + fin.y.toFixed(1);
      let finTrait = fin,
        p = null;
      if (l.type === 'generalisation') {
        p = G.pointe(debut.x, debut.y, fin.x, fin.y, 'triangle', 13);
        finTrait = G.pointSur(fin.x, fin.y, debut.x, debut.y, p.recul, 0);
      } else if (l.type !== 'association') p = G.pointe(debut.x, debut.y, fin.x, fin.y, 'ouverte', 11);
      const dTrait =
        'M' +
        debut.x.toFixed(1) +
        ' ' +
        debut.y.toFixed(1) +
        ' L' +
        finTrait.x.toFixed(1) +
        ' ' +
        finTrait.y.toFixed(1);
      N.svg('path', { d: d, class: 'cv-zone-clic' }, grp);
      N.svg(
        'path',
        { d: dTrait, class: 'cv-trait' + (l.type === 'include' || l.type === 'extend' ? ' cv-pointille' : '') },
        grp,
      );
      if (p) N.svg('path', { d: p.d, class: 'cv-pointe' + (p.ouverte ? ' ouverte' : '') }, grp);
      const texte = l.type === 'include' || l.type === 'extend' ? '« ' + l.type + ' »' : l.etiquette;
      if (texte) N.texteSvg(grp, (debut.x + fin.x) / 2, (debut.y + fin.y) / 2 - 5, texte, 'cv-nom-lien', 'middle');
    });
    const gNoeuds = N.svg('g', { class: 'cv-noeuds' }, g);
    m.cas.forEach(function (c) {
      const t = tailleCas(c),
        x = (c.x || 0) + t.l / 2,
        y = (c.y || 0) + t.h / 2;
      const grp = N.svg(
        'g',
        { class: 'cv-cas', 'data-noeud': avecId ? c.nom : null, 'data-mobile': avecId ? '' : null, 'data-nom': c.nom },
        gNoeuds,
      );
      N.svg('ellipse', { cx: x, cy: y, rx: t.l / 2, ry: t.h / 2, class: 'cv-boite cv-ellipse' }, grp);
      t.lignes.forEach(function (l, i) {
        N.texteSvg(grp, x, y + 4.5 + (i - (t.lignes.length - 1) / 2) * H_LIGNE, l, 'cv-nom-cas', 'middle');
      });
    });
    m.acteurs.forEach(function (a) {
      const t = tailleActeur(a),
        x0 = a.x || 0,
        y0 = a.y || 0,
        cx = x0 + t.l / 2;
      const grp = N.svg(
        'g',
        {
          class: 'cv-acteur ' + a.genre,
          'data-noeud': avecId ? a.nom : null,
          'data-mobile': avecId ? '' : null,
          'data-nom': a.nom,
        },
        gNoeuds,
      );
      N.svg('rect', { x: x0, y: y0, width: t.l, height: t.h, class: 'cv-zone-clic-rect' }, grp);
      if (a.genre === 'systeme') {
        N.svg('rect', { x: x0, y: y0, width: t.l, height: t.h, rx: 2, class: 'cv-boite' }, grp);
        N.texteSvg(grp, cx, y0 + 16, '« actor »', 'cv-stereo', 'middle');
        t.lignes.forEach(function (l, i) {
          N.texteSvg(grp, cx, y0 + 34 + i * H_LIGNE, l, 'cv-nom-cas', 'middle');
        });
      } else {
        N.svg('circle', { cx: cx, cy: y0 + 7, r: 6.5, class: 'cv-boite' }, grp);
        N.svg(
          'path',
          {
            d:
              'M' +
              cx +
              ' ' +
              (y0 + 14) +
              ' v14 M' +
              (cx - 11) +
              ' ' +
              (y0 + 19) +
              ' h22 M' +
              cx +
              ' ' +
              (y0 + 28) +
              ' l-9 12 M' +
              cx +
              ' ' +
              (y0 + 28) +
              ' l9 12',
            class: 'cv-trait',
          },
          grp,
        );
        t.lignes.forEach(function (l, i) {
          N.texteSvg(grp, cx, y0 + H_BONHOMME + 13 + i * H_LIGNE, l, 'cv-nom-cas', 'middle');
        });
      }
    });
  }

  function cadre(m: ModeleCas): Boite {
    const bs: Boite[] = (m.acteurs as ElementCas[]).concat(m.cas).map(function (e) {
        return boite(m, e.nom)!;
      }),
      s = cadreSysteme(m);
    if (s) bs.push(s);
    if (!bs.length) return { x: 0, y: 0, l: 200, h: 80 };
    const x0 =
        Math.min.apply(
          null,
          bs.map(function (b) {
            return b.x;
          }),
        ) - 16,
      y0 =
        Math.min.apply(
          null,
          bs.map(function (b) {
            return b.y;
          }),
        ) - 16;
    return {
      x: x0,
      y: y0,
      l:
        Math.max.apply(
          null,
          bs.map(function (b) {
            return b.x + b.l;
          }),
        ) -
        x0 +
        16,
      h:
        Math.max.apply(
          null,
          bs.map(function (b) {
            return b.y + b.h;
          }),
        ) -
        y0 +
        16,
    };
  }

  /* Édition ---------------------------------------------------------------------- */

  function creer(conteneur: HTMLElement, ctx: ContexteVue<ModeleCas, OptionsAtelier>): InstanceVue<ModeleCas> {
    let m: ModeleCas = null!;
    const ro = ctx.lectureSeule;
    let peinture: number | null = null,
      derniers: SurlignageVue[] | null = null;
    const cv = new A.Canevas(conteneur, {
      hauteur: ctx.hauteur,
      lectureSeule: ro,
      libelle: tr("Diagramme de cas d'utilisation", 'Use case diagram'),
      position: function (id) {
        const e = trouver(id)!;
        return { x: e.x!, y: e.y! };
      },
      centre: function (id) {
        return centre(boite(m, id)!);
      },
      surDeplacer: function (id, x, y) {
        const e = trouver(id)!;
        e.x = x;
        e.y = y;
        redessiner();
        ctx.modifie(m, false);
      },
      surFinGeste: function () {
        ctx.modifie(m, true);
      },
      surLier: function (a, b) {
        cv.definirMode('normal');
        majOutils();
        if (a === b) return;
        const acteurA = estActeur(a),
          acteurB = estActeur(b);
        const l: LienCas = {
          type: acteurA && acteurB ? 'generalisation' : acteurA || acteurB ? 'association' : 'include',
          a: acteurB && !acteurA ? b : a,
          b: acteurB && !acteurA ? a : b,
          etiquette: '',
        };
        m.liens.push(l);
        dessinerTout();
        ctx.modifie(m, true);
        if (!acteurA && !acteurB) editerLien(m.liens.length - 1);
      },
      surDoubleClic: function (c, p, e) {
        if (ro) return;
        if (!c) {
          if (p) nouveauCas(p.x, p.y);
          return;
        }
        if (c.type === 'noeud') editerElement(c.id, e as MouseEvent);
        else editerLien(Number(c.id), e as MouseEvent);
      },
      surSupprimer: function (sel) {
        if (sel.type === 'noeud') {
          m.acteurs = m.acteurs.filter(function (a) {
            return a.nom !== sel.id;
          });
          m.cas = m.cas.filter(function (c) {
            return c.nom !== sel.id;
          });
          m.liens = m.liens.filter(function (l) {
            return l.a !== sel.id && l.b !== sel.id;
          });
        } else m.liens.splice(Number(sel.id), 1);
        cv.selectionner(null, true);
        dessinerTout();
        ctx.modifie(m, true);
      },
      surClic: function (c) {
        if (!ctx.surClicElement) return;
        if (c.type === 'noeud') ctx.surClicElement(c.id);
        else {
          const l = m.liens[Number(c.id)];
          if (l) ctx.surClicElement(l.a + '--' + l.b);
        }
      },
      surEchap: majOutils,
    });
    function trouver(id: string): ActeurCas | ElementCas | undefined {
      return (
        m.acteurs.find(function (a) {
          return a.nom === id;
        }) ||
        m.cas.find(function (c) {
          return c.nom === id;
        })
      );
    }
    function estActeur(id: string): boolean {
      return m.acteurs.some(function (a) {
        return a.nom === id;
      });
    }
    function redessiner() {
      if (!peinture)
        peinture = requestAnimationFrame(function () {
          peinture = null;
          dessinerTout();
        });
    }
    function dessinerTout() {
      cv.vider();
      if (!m) return;
      dessiner(cv.monde, m, true);
      cv.marquerSelection();
      if (derniers) appliquer(derniers);
    }
    function nomLibre(base: string): string {
      if (!trouver(base)) return base;
      let i = 2;
      while (trouver(base + ' ' + i)) i++;
      return base + ' ' + i;
    }
    function nouveauCas(x: number, y: number) {
      const c = {
        nom: nomLibre(tr('Nouveau cas', 'New use case')),
        x: A.disposition.aligner(x - 60),
        y: A.disposition.aligner(y - 26),
      };
      m.cas.push(c);
      dessinerTout();
      ctx.modifie(m, false); // entre dans l'historique à la validation du formulaire
      cv.selectionner({ type: 'noeud', id: c.nom });
      editerElement(c.nom);
    }
    function nouvelActeur(x: number, y: number) {
      const a: ActeurCas = {
        nom: nomLibre(tr('Acteur', 'Actor')),
        genre: 'humain',
        x: A.disposition.aligner(x - 35),
        y: A.disposition.aligner(y - 30),
      };
      m.acteurs.push(a);
      dessinerTout();
      ctx.modifie(m, false);
      cv.selectionner({ type: 'noeud', id: a.nom });
      editerElement(a.nom);
    }
    function position(e: MouseEvent | undefined, type: string, id: string | number): Partial<Point> {
      if (e && e.clientX != null) return { x: e.clientX + 10, y: e.clientY + 10 };
      const el = cv.monde.querySelector(
        '[' + (type === 'lien' ? 'data-lien' : 'data-noeud') + '="' + CSS.escape(String(id)) + '"]',
      );
      if (!el) return {};
      const r = el.getBoundingClientRect();
      return { x: r.right + 8, y: r.top };
    }
    function editerElement(id: string, ev?: MouseEvent) {
      const e = trouver(id) as ActeurCas,
        acteur = estActeur(id),
        p = position(ev, 'noeud', id);
      const champs: ChampFormulaire[] = [{ nom: 'nom', libelle: tr('Nom', 'Name'), valeur: e.nom }];
      if (acteur)
        champs.push({
          nom: 'systeme',
          libelle: tr('Acteur non humain (« actor »)', 'Non-human actor (“actor”)'),
          type: 'case',
          valeur: e.genre === 'systeme',
        });
      A.formulaire.ouvrir<{ nom: string; systeme: boolean }>(cv.racine, {
        x: p.x,
        y: p.y,
        titre: acteur ? tr('Acteur', 'Actor') : tr("Cas d'utilisation", 'Use case'),
        champs: champs,
        surValider: function (v) {
          const nom = v.nom.trim().replace(/\s+/g, ' ');
          if (!nom) return tr('Le nom est vide.', 'The name is empty.');
          if (/\s(--|\.\.>)\s|:/.test(nom))
            return tr('Pas de « : », de « -- » ni de « ..> » dans un nom.', 'No “:”, “--” or “..>” in a name.');
          if (nom !== e.nom && trouver(nom)) return tr('Ce nom est déjà pris.', 'This name is already taken.');
          m.liens.forEach(function (l) {
            if (l.a === e.nom) l.a = nom;
            if (l.b === e.nom) l.b = nom;
          });
          e.nom = nom;
          if (acteur) e.genre = v.systeme ? 'systeme' : 'humain';
          dessinerTout();
          ctx.modifie(m, true);
        },
        surSupprimer: function () {
          cv.options.surSupprimer!({ type: 'noeud', id: e.nom });
        },
        surFermer: function () {
          cv.racine.focus({ preventScroll: true });
        },
      });
    }
    function editerLien(i: number, ev?: MouseEvent) {
      const l = m.liens[i],
        p = position(ev, 'lien', i),
        champs: ChampFormulaire[] = [];
      const acteurs = estActeur(l.a) && estActeur(l.b),
        mixte = estActeur(l.a) !== estActeur(l.b);
      if (mixte)
        champs.push({
          nom: 'etiquette',
          libelle: tr('Étiquette (par exemple : secondaire)', 'Label (for example: secondaire)'),
          valeur: l.etiquette,
        });
      else if (acteurs)
        champs.push({
          nom: 'type',
          libelle: tr('Nature', 'Kind'),
          type: 'choix',
          valeur: 'generalisation',
          options: [['generalisation', tr('Généralisation', 'Generalization')]],
        });
      else
        champs.push({
          nom: 'type',
          libelle: tr('Nature', 'Kind'),
          type: 'choix',
          valeur: l.type,
          options: [
            ['include', '« include »'],
            ['extend', '« extend »'],
            ['generalisation', tr('Généralisation', 'Generalization')],
          ],
        });
      const fleche = mixte ? ' – ' : ' → ';
      A.formulaire.ouvrir<{ etiquette: string; type: TypeLienCas }>(cv.racine, {
        x: p.x,
        y: p.y,
        titre: l.a + fleche + l.b,
        champs: champs,
        actions: mixte
          ? []
          : [
              {
                libelle: tr('Inverser', 'Reverse'),
                action: function () {
                  A.formulaire.fermer(false);
                  const x = l.a;
                  l.a = l.b;
                  l.b = x;
                  dessinerTout();
                  ctx.modifie(m, true);
                },
              },
            ],
        surValider: function (v) {
          if (mixte) l.etiquette = v.etiquette.trim();
          else l.type = v.type;
          dessinerTout();
          ctx.modifie(m, true);
        },
        surSupprimer: function () {
          cv.options.surSupprimer!({ type: 'lien', id: String(i) });
        },
        surFermer: function () {
          cv.racine.focus({ preventScroll: true });
        },
      });
    }
    let boutonLier: HTMLButtonElement | null = null;
    function majOutils() {
      if (boutonLier) boutonLier.classList.toggle('actif', cv.mode === 'lier');
    }
    function appliquer(liste: SurlignageVue[]) {
      function norme(t: unknown): string {
        return N.sansAccents(String(t == null ? '' : t))
          .toLowerCase()
          .replace(/\s+/g, '');
      }
      cv.surligner(
        liste.map(function (s) {
          const t = norme(s.cible),
            els: Element[] = [];
          Array.prototype.forEach.call(cv.monde.querySelectorAll('[data-nom], [data-arc]'), function (e) {
            if (norme(e.getAttribute('data-nom') || e.getAttribute('data-arc')) === t) els.push(e);
          });
          return { classe: s.classe, elements: els };
        }),
      );
    }
    // Près du centre de la vue, à la première place libre
    function auCentre(f: (x: number, y: number) => void) {
      const r = cv.svg.getBoundingClientRect(),
        p = cv.point({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
      const q = A.disposition.placeLibre(
        p,
        (m.acteurs as ElementCas[]).concat(m.cas).map(function (e) {
          return boite(m, e.nom)!;
        }),
        110,
        60,
        170,
        90,
      );
      f(q.x, q.y);
    }
    let premier = true;
    return {
      canevas: cv,
      afficher: function (modele) {
        m = modele;
        const place = placer(m, false);
        dessinerTout();
        if (premier || place) {
          premier = false;
          requestAnimationFrame(function () {
            cv.ajuster(1.2);
          });
        }
        if (place) ctx.modifie(m, false);
      },
      outils: function () {
        if (ro) return [];
        const acteur = N.bouton(
          tr('+ Acteur', '+ Actor'),
          'petit',
          function () {
            auCentre(nouvelActeur);
          },
          tr('Ajouter un acteur', 'Add an actor'),
        );
        const cas = N.bouton(
          tr('+ Cas', '+ Use case'),
          'petit',
          function () {
            auCentre(nouveauCas);
          },
          tr(
            "Ajouter un cas d'utilisation (ou double-clic sur le fond)",
            'Add a use case (or double-click the background)',
          ),
        );
        boutonLier = N.bouton(
          tr('Relier', 'Link'),
          'petit',
          function () {
            cv.definirMode(cv.mode === 'lier' ? 'normal' : 'lier');
            majOutils();
          },
          tr(
            'Relier deux éléments : glisser du premier au second',
            'Link two elements: drag from the first to the second',
          ),
        );
        return [acteur, cas, boutonLier];
      },
      surligner: function (liste) {
        derniers = liste;
        appliquer(liste);
      },
      effacerSurlignage: function () {
        derniers = null;
        cv.effacerSurlignage();
      },
      reorganiser: function () {
        if (!m) return;
        placer(m, true);
        dessinerTout();
        ctx.modifie(m, true);
        requestAnimationFrame(function () {
          cv.ajuster(1.2);
        });
      },
      ajuster: function () {
        cv.ajuster(1.2);
      },
      focus: function () {
        cv.racine.focus();
      },
    };
  }

  function statique(modele: ModeleCas): Element {
    const m = N.copie(modele);
    placer(m, false);
    const svg = N.svg('svg', { class: 'atelier-svg statique', role: 'img' });
    dessiner(N.svg('g', null, svg), m, false);
    const b = cadre(m);
    svg.setAttribute('viewBox', b.x + ' ' + b.y + ' ' + b.l + ' ' + b.h);
    svg.setAttribute('width', String(Math.round(b.l)));
    return svg;
  }

  A.vues.cas = {
    creer: creer,
    statique: statique,
    reorganisable: true,
    get aideVide() {
      return A.tr(
        '« + Acteur » et « + Cas », ou double-cliquer sur le fond, puis « Relier » ; ou écrire dans la vue texte.',
        '“+ Actor” and “+ Use case”, or double-click the background, then “Link”; or write in the text view.',
      );
    },
  };
})(window.Atelier as Atelier);
