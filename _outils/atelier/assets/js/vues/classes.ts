/* ==========================================================================
   Atelier · vue « classes » : diagramme de classes UML (interface)
   --------------------------------------------------------------------------
   Dessin sur le canevas : classes déplaçables, associations avec
   multiplicités, rôles et nom, compositions, agrégations, héritages,
   réalisations, dépendances, classes d'association en pointillés, objets.
   Édition : « + Classe », double-clic sur le fond (nouvelle classe) ou sur
   un élément (formulaire), mode « Relier » (glisser d'une classe à une
   autre), Suppr. Les membres d'une classe s'éditent dans la syntaxe texte.
   ========================================================================== */
(function (A: Atelier) {
  'use strict';

  const N = A.noyau,
    G = A.geometrie,
    tr = A.tr,
    E = function () {
      return A.editeurs.classes;
    };
  const H_LIGNE = 18,
    H_ENTETE = 28,
    MARGE = 8,
    L_MIN = 120;

  /* Mesures et géométrie ------------------------------------------------------- */

  function titreClasse(c: ClasseUml): string {
    return c.genre === 'objet' ? c.nom + ' : ' + c.type : c.nom;
  }
  function libelleMembre(a: AttributClasse): string {
    return E()
      .ecrireMembre(a)
      .replace(/\s*\{(PK|pk|id)\}/, '');
  }

  function tailleClasse(c: ClasseUml): { l: number; h: number; hEntete: number } {
    const pNom = N.police('--police-texte', 14, 650),
      pMembre = N.police('--police-code', 12.5, 400),
      pSt = N.police('--police-texte', 11.5, 400);
    const st = etiquetteStereo(c);
    let larg = N.largeurTexte(titreClasse(c), pNom);
    if (st) larg = Math.max(larg, N.largeurTexte(st, pSt));
    c.attributs.forEach(function (a) {
      larg = Math.max(larg, N.largeurTexte(libelleMembre(a), pMembre) + (E().estCle(a) ? 0 : 0));
    });
    (c.methodes || []).forEach(function (m) {
      larg = Math.max(larg, N.largeurTexte(E().ecrireMethode(m), pMembre));
    });
    const hEntete = H_ENTETE + (st ? 14 : 0);
    const nA = Math.max(1, c.attributs.length),
      nM = (c.methodes || []).length;
    return {
      l: Math.max(L_MIN, Math.ceil(larg + 2 * MARGE + 4)),
      h: hEntete + nA * H_LIGNE + MARGE + (nM ? nM * H_LIGNE + MARGE : 0),
      hEntete: hEntete,
    };
  }
  function etiquetteStereo(c: ClasseUml): string {
    if (c.genre === 'interface') return '«interface»';
    if (c.genre === 'enumeration') return tr('«énumération»', '«enumeration»');
    return c.stereotype ? '«' + c.stereotype + '»' : '';
  }

  function rectangles(m: ModeleClasses): Record<string, RectClasse> {
    const r: Record<string, RectClasse> = {};
    m.classes.forEach(function (c) {
      const t = tailleClasse(c);
      r[c.nom.toLowerCase()] = { x: c.x || 0, y: c.y || 0, l: t.l, h: t.h, hEntete: t.hEntete, classe: c };
    });
    return r;
  }

  // Donne une place aux classes qui n'en ont pas. Les classes ordinaires sont placées par forces ;
  // une classe d'association à placer se met ensuite
  // au milieu de son association, du côté le moins encombré (convention UML)
  function placer(m: ModeleClasses, tout: boolean): boolean {
    const noeuds = m.classes.map(function (c) {
      const t = tailleClasse(c);
      return {
        id: c.nom.toLowerCase(),
        l: t.l,
        h: t.h,
        x: (tout ? null : c.x) as number,
        y: (tout ? null : c.y) as number,
        c: c,
      } as NoeudClasse;
    });
    if (
      !tout &&
      noeuds.every(function (n) {
        return n.x != null && n.y != null;
      })
    )
      return false;
    const parId: Record<string, NoeudClasse> = {},
      assoc: Record<string, LienClasses> = {};
    noeuds.forEach(function (n) {
      parId[n.id] = n;
    });
    m.liens.forEach(function (l) {
      if (l.classeAsso && parId[l.classeAsso.toLowerCase()]) assoc[l.classeAsso.toLowerCase()] = l;
    });
    const aPoser = noeuds.filter(function (n) {
      return assoc[n.id] && n.x == null;
    });
    const principaux = noeuds.filter(function (n) {
      return aPoser.indexOf(n) < 0;
    });
    const liens = m.liens.map(function (l) {
      return { a: l.a.toLowerCase(), b: l.b.toLowerCase() };
    });
    A.disposition.placer(principaux, liens, { ecart: 60, tout: tout });
    aPoser.forEach(function (n) {
      const l = assoc[n.id],
        a = parId[l.a.toLowerCase()],
        b = parId[l.b.toLowerCase()];
      if (!a || !b || a.x == null || b.x == null) {
        n.x = 0;
        n.y = 0;
        return;
      }
      if (a === b) {
        n.x = A.disposition.aligner(a.x + a.l + 90);
        n.y = A.disposition.aligner(a.y - 20);
        return;
      }
      const ax = a.x + a.l / 2,
        ay = a.y + a.h / 2,
        bx = b.x + b.l / 2,
        by = b.y + b.h / 2;
      const mx = (ax + bx) / 2,
        my = (ay + by) / 2,
        dx = bx - ax,
        dy = by - ay,
        d = Math.sqrt(dx * dx + dy * dy) || 1;
      const px = -dy / d,
        py = dx / d,
        recul = 40 + (Math.abs(px) * n.l) / 2 + (Math.abs(py) * n.h) / 2;
      const poses = noeuds.filter(function (x) {
        return x !== n && x.x != null;
      });
      function genant(cx: number, cy: number): number {
        const r = { x: cx - n.l / 2 - 12, y: cy - n.h / 2 - 12, l: n.l + 24, h: n.h + 24 };
        return poses.filter(function (x) {
          return x.x < r.x + r.l && x.x + x.l > r.x && x.y < r.y + r.h && x.y + x.h > r.y;
        }).length;
      }
      const c1 = { x: mx + px * recul, y: my + py * recul },
        c2 = { x: mx - px * recul, y: my - py * recul };
      const c = genant(c2.x, c2.y) < genant(c1.x, c1.y) ? c2 : c1;
      n.x = A.disposition.aligner(c.x - n.l / 2);
      n.y = A.disposition.aligner(c.y - n.h / 2);
    });
    if (aPoser.length) A.disposition.separer(noeuds, aPoser, 20);
    if (
      tout ||
      !noeuds.some(function (n) {
        return n.c.x != null;
      })
    ) {
      const mx0 = Math.min.apply(
          null,
          noeuds.map(function (n) {
            return n.x;
          }),
        ),
        my0 = Math.min.apply(
          null,
          noeuds.map(function (n) {
            return n.y;
          }),
        );
      noeuds.forEach(function (n) {
        n.x = A.disposition.aligner(n.x - mx0 + 20);
        n.y = A.disposition.aligner(n.y - my0 + 20);
      });
    }
    noeuds.forEach(function (n) {
      n.c.x = n.x;
      n.c.y = n.y;
    });
    return true;
  }

  /* Dessin ----------------------------------------------------------------------- */

  function dessinerClasse(g: SVGGElement, c: ClasseUml, r: RectClasse, avecId: boolean) {
    const grp = N.svg(
      'g',
      {
        class: 'cv-classe' + (c.genre === 'abstraite' ? ' abstraite' : c.genre === 'objet' ? ' objet' : ''),
        'data-noeud': avecId ? c.nom : null,
        'data-mobile': avecId ? '' : null,
      },
      g,
    );
    N.svg('rect', { x: r.x, y: r.y, width: r.l, height: r.h, rx: 3, class: 'cv-boite' }, grp);
    N.svg(
      'rect',
      { x: r.x + 0.75, y: r.y + 0.75, width: r.l - 1.5, height: r.hEntete - 0.75, rx: 2.5, class: 'cv-entete' },
      grp,
    );
    const st = etiquetteStereo(c);
    let y = r.y + 19;
    if (st) {
      N.texteSvg(grp, r.x + r.l / 2, r.y + 15, st, 'cv-stereo', 'middle');
      y += 13;
    }
    N.texteSvg(grp, r.x + r.l / 2, y, titreClasse(c), 'cv-nom', 'middle');
    N.svg('line', { x1: r.x, y1: r.y + r.hEntete, x2: r.x + r.l, y2: r.y + r.hEntete, class: 'cv-separateur' }, grp);
    let ya = r.y + r.hEntete + MARGE / 2 + 13;
    c.attributs.forEach(function (a) {
      const t = N.texteSvg(grp, r.x + MARGE, ya, libelleMembre(a), 'cv-membre' + (E().estCle(a) ? ' cv-cle' : ''));
      t.setAttribute('data-cible', c.nom + '.' + a.nom);
      ya += H_LIGNE;
    });
    if (!c.attributs.length) ya += H_LIGNE;
    if ((c.methodes || []).length) {
      const ys = ya - 13 + MARGE / 2;
      N.svg('line', { x1: r.x, y1: ys, x2: r.x + r.l, y2: ys, class: 'cv-separateur' }, grp);
      ya = ys + MARGE / 2 + 13;
      c.methodes.forEach(function (m) {
        const t = N.texteSvg(grp, r.x + MARGE, ya, E().ecrireMethode(m), 'cv-membre');
        t.setAttribute('data-cible', c.nom + '.' + m.nom + '()');
        ya += H_LIGNE;
      });
    }
    return grp;
  }

  function cleLien(l: LienClasses): string {
    return [l.a.toLowerCase(), l.b.toLowerCase()].sort().join('~');
  }

  function dessinerLien(
    g: SVGGElement,
    l: LienClasses,
    i: number,
    rects: Record<string, RectClasse>,
    decalage: number,
    avecId: boolean,
  ) {
    const ra = rects[l.a.toLowerCase()],
      rb = rects[l.b.toLowerCase()];
    if (!ra || !rb) return null;
    const grp = N.svg(
      'g',
      { class: 'cv-lien cv-' + l.genre, 'data-lien': avecId ? String(i) : null, 'data-paire': cleLien(l) },
      g,
    );
    const pointille = l.genre === 'realisation' || l.genre === 'dependance';
    let d: string, a: ExtremiteLien, b: ExtremiteLien, milieu: Point & { ancre?: string };
    if (ra === rb) {
      // Boucle réflexive, sur un coin supérieur, à tour de rôle à droite et à gauche
      const s = decalage % 2 ? -1 : 1,
        k = Math.floor(decalage / 2) * 16;
      const x0 = s > 0 ? ra.x + ra.l : ra.x,
        y0 = ra.y + Math.min(ra.h * 0.35, 40) + k,
        x1 = x0 - s * (ra.l * 0.3 + k),
        y1 = ra.y;
      const ext = 34 + k;
      d = 'M' + x0 + ' ' + y0 + ' H' + (x0 + s * ext) + ' V' + (y1 - ext) + ' H' + x1 + ' V' + y1;
      a = { x: x0, y: y0, vx: x0 + s * 20, vy: y0 };
      b = { x: x1, y: y1, vx: x1, vy: y1 - 20 };
      milieu = { x: x0 + s * (ext + 6), y: (y0 + y1 - ext) / 2, ancre: s > 0 ? 'start' : 'end' };
    } else {
      const ca = { x: ra.x + ra.l / 2, y: ra.y + ra.h / 2 },
        cb = { x: rb.x + rb.l / 2, y: rb.y + rb.h / 2 };
      // Associations parallèles : le segment entre les centres est décalé perpendiculairement
      const L = G.longueur(ca.x, ca.y, cb.x, cb.y) || 1,
        px = (-(cb.y - ca.y) / L) * decalage,
        py = ((cb.x - ca.x) / L) * decalage;
      const ca2 = { x: ca.x + px, y: ca.y + py },
        cb2 = { x: cb.x + px, y: cb.y + py };
      const pa = G.dedans(ra, ca2.x, ca2.y) ? G.sortieRect(ra, ca2.x, ca2.y, cb2.x, cb2.y) : G.bordRect(ra, cb.x, cb.y);
      const pb = G.dedans(rb, cb2.x, cb2.y) ? G.sortieRect(rb, cb2.x, cb2.y, ca2.x, ca2.y) : G.bordRect(rb, ca.x, ca.y);
      a = { x: pa.x, y: pa.y, vx: pb.x, vy: pb.y };
      b = { x: pb.x, y: pb.y, vx: pa.x, vy: pa.y };
      d = 'M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ' L' + b.x.toFixed(1) + ' ' + b.y.toFixed(1);
      milieu = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
    // Têtes et raccourcissement du trait
    let teteA: FormePointe | null = null,
      teteB: FormePointe | null = null;
    if (l.genre === 'composition') teteA = 'losange-plein';
    else if (l.genre === 'agregation') teteA = 'losange';
    else if (l.genre === 'heritage' || l.genre === 'realisation') teteB = 'triangle';
    else if (l.genre === 'dependance') teteB = 'ouverte';
    else if (l.navigable === 'b') teteB = 'ouverte';
    else if (l.navigable === 'a') teteA = 'ouverte';
    N.svg('path', { d: d, class: 'cv-zone-clic' }, grp);
    N.svg('path', { d: d, class: pointille ? 'cv-trait cv-pointille' : 'cv-trait' }, grp);
    (
      [
        [teteA, a],
        [teteB, b],
      ] as [FormePointe | null, ExtremiteLien][]
    ).forEach(function (x) {
      if (!x[0]) return;
      const p = G.pointe(x[1].vx, x[1].vy, x[1].x, x[1].y, x[0], x[0].indexOf('losange') === 0 ? 11 : 13);
      N.svg(
        'path',
        { d: p.d, class: 'cv-pointe' + (x[0] === 'losange-plein' ? ' pleine' : '') + (p.ouverte ? ' ouverte' : '') },
        grp,
      );
    });
    // Multiplicités (côté extérieur) et rôles (côté intérieur) près de chaque extrémité
    const cote = ra === rb && decalage % 2 ? -1 : 1; // boucle de gauche : le rôle reste à l'intérieur de la boucle
    function etiquettes(ext: ExtremiteLien, mult: string, role: string, signe: number) {
      const recul =
        ext === a && (teteA || '').indexOf('losange') === 0 ? 24 : ext === b && teteB === 'triangle' ? 20 : 12;
      if (mult) {
        const pm = G.pointSur(ext.x, ext.y, ext.vx, ext.vy, recul + 8, 11 * signe);
        N.texteSvg(grp, pm.x, pm.y + 4, mult, 'cv-mult', 'middle');
      }
      if (role) {
        // Sur une boucle, le rôle du haut part du trait ; ailleurs, il est centré, assez loin de la boîte pour ne pas passer dessous
        const boucle = ra === rb && ext === b;
        const long = G.longueur(ext.x, ext.y, ext.vx, ext.vy) || 1;
        const sortie =
          ra === rb
            ? 0
            : ((N.largeurTexte(role, N.police('--police-texte', 12, 400)) / 2) * Math.abs(ext.vx - ext.x)) / long;
        // Associations parallèles : rôles décalés le long du trait, sinon ils se recouvrent quand les traits sont verticaux
        const pr = G.pointSur(
          ext.x,
          ext.y,
          ext.vx,
          ext.vy,
          recul + 8 + sortie + (ra !== rb && decalage > 0 ? 15 : 0),
          (boucle ? -6 : -12) * signe,
        );
        N.texteSvg(grp, pr.x, pr.y + 4, role, 'cv-role', boucle ? (cote > 0 ? 'start' : 'end') : 'middle');
      }
    }
    etiquettes(a, l.ma, l.ra, cote);
    etiquettes(b, l.mb, l.rb, -cote);
    if (l.nom) {
      const fleche = l.sens === '>' ? ' ▸' : '',
        avant = l.sens === '<' ? '◂ ' : '';
      const pn = ra === rb ? milieu : G.pointSur(a.x, a.y, b.x, b.y, G.longueur(a.x, a.y, b.x, b.y) / 2, -10);
      N.texteSvg(
        grp,
        pn.x,
        pn.y + (ra === rb ? 4 : 0),
        avant + l.nom + fleche,
        'cv-nom-lien',
        milieu.ancre || 'middle',
      );
    }
    return { groupe: grp, milieu: milieu };
  }

  function dessiner(g: SVGGElement, m: ModeleClasses, avecId: boolean): Record<string, RectClasse> {
    const rects = rectangles(m);
    const parPaire: Record<string, LienClasses[]> = {};
    m.liens.forEach(function (l) {
      const k = cleLien(l);
      (parPaire[k] = parPaire[k] || []).push(l);
    });
    const milieux: Record<number, Point> = {};
    const gLiens = N.svg('g', { class: 'cv-liens' }, g);
    m.liens.forEach(function (l, i) {
      const grp = parPaire[cleLien(l)],
        k = grp.indexOf(l),
        n = grp.length;
      const dec = l.a.toLowerCase() === l.b.toLowerCase() ? k : (k - (n - 1) / 2) * 34; // écart entre associations parallèles : leurs noms ne se chevauchent pas
      const r = dessinerLien(gLiens, l, i, rects, dec, avecId);
      if (r) milieux[i] = r.milieu;
    });
    // Classes d'association : pointillés du milieu de l'association vers la classe
    m.liens.forEach(function (l, i) {
      const rc = l.classeAsso && rects[l.classeAsso.toLowerCase()],
        mi = milieux[i];
      if (!rc || !mi) return;
      const p = G.bordRect(rc, mi.x, mi.y);
      N.svg(
        'line',
        { x1: mi.x, y1: mi.y, x2: p.x, y2: p.y, class: 'cv-trait cv-pointille cv-attache', 'data-paire': cleLien(l) },
        gLiens,
      );
    });
    const gClasses = N.svg('g', { class: 'cv-classes' }, g);
    m.classes.forEach(function (c) {
      dessinerClasse(gClasses, c, rects[c.nom.toLowerCase()], avecId);
    });
    return rects;
  }

  function cadre(rects: Record<string, RectClasse>, m: ModeleClasses): Boite {
    const xs: number[] = [],
      ys: number[] = [];
    Object.keys(rects).forEach(function (k) {
      const r = rects[k];
      xs.push(r.x, r.x + r.l);
      ys.push(r.y, r.y + r.h);
    });
    m.liens.forEach(function (l) {
      if (l.a.toLowerCase() === l.b.toLowerCase() && rects[l.a.toLowerCase()]) {
        const r = rects[l.a.toLowerCase()];
        xs.push(r.x - 90, r.x + r.l + 90);
        ys.push(r.y - 50);
      }
    });
    if (!xs.length) return { x: 0, y: 0, l: 200, h: 80 };
    const x0 = Math.min.apply(null, xs) - 40,
      y0 = Math.min.apply(null, ys) - 30;
    return { x: x0, y: y0, l: Math.max.apply(null, xs) - x0 + 40, h: Math.max.apply(null, ys) - y0 + 30 };
  }

  /* Vue interactive ------------------------------------------------------------------- */

  function creer(conteneur: HTMLElement, ctx: ContexteVue<ModeleClasses, OptionsClasses>): InstanceVue<ModeleClasses> {
    let m: ModeleClasses = null!;
    const ro = ctx.lectureSeule;
    let genreLien: GenreLienClasses = 'association',
      peinture: number | null = null;
    const cv = new A.Canevas(conteneur, {
      hauteur: ctx.hauteur,
      lectureSeule: ro,
      libelle: tr('Diagramme de classes', 'Class diagram'),
      position: function (id) {
        const c = trouver(id)!;
        return { x: c.x!, y: c.y! };
      },
      centre: function (id) {
        const c = trouver(id)!,
          t = tailleClasse(c);
        return { x: c.x! + t.l / 2, y: c.y! + t.h / 2 };
      },
      surDeplacer: function (id, x, y) {
        const c = trouver(id)!;
        c.x = x;
        c.y = y;
        redessiner();
        ctx.modifie(m, false);
      },
      surFinGeste: function () {
        ctx.modifie(m, true);
      },
      surLier: function (a, b) {
        const l: LienClasses = {
          a: trouver(a)!.nom,
          b: trouver(b)!.nom,
          genre: genreLien,
          ma: '',
          ra: '',
          mb: '',
          rb: '',
          nom: '',
          sens: '',
          navigable: '',
          classeAsso: '',
        };
        const objets = trouver(a)!.genre === 'objet' && trouver(b)!.genre === 'objet';
        if (genreLien === 'composition' && !objets) l.ma = '1';
        m.liens.push(l);
        redessiner();
        ctx.modifie(m, true);
        cv.definirMode('normal');
        majOutils();
        if (!objets && (genreLien === 'association' || genreLien === 'composition' || genreLien === 'agregation'))
          editerLien(m.liens.length - 1);
      },
      surDoubleClic: function (c, p, e) {
        if (ro) return;
        if (!c) {
          if (p) nouvelleClasse(p.x, p.y);
          return;
        }
        if (c.type === 'noeud') editerClasse(c.id, e as MouseEvent);
        else editerLien(Number(c.id), e as MouseEvent);
      },
      surSupprimer: function (sel) {
        if (sel.type === 'noeud') {
          const c = trouver(sel.id)!;
          m.classes.splice(m.classes.indexOf(c), 1);
          m.liens = m.liens.filter(function (l) {
            return l.a.toLowerCase() !== c.nom.toLowerCase() && l.b.toLowerCase() !== c.nom.toLowerCase();
          });
          m.liens.forEach(function (l) {
            if (l.classeAsso && l.classeAsso.toLowerCase() === c.nom.toLowerCase()) l.classeAsso = '';
          });
        } else m.liens.splice(Number(sel.id), 1);
        cv.selectionner(null, true);
        redessiner();
        ctx.modifie(m, true);
      },
      surClic: function (c, e) {
        if (ctx.surClicElement) ctx.surClicElement(cibleElement(c, e) as string, e);
      },
      surEchap: majOutils,
    });

    function trouver(id: string) {
      return m.classes.find(function (c) {
        return c.nom.toLowerCase() === String(id).toLowerCase();
      });
    }
    function cibleElement(c: SelectionCanevas, e?: Event): string | null | undefined {
      if (c.type === 'lien') {
        const l = m.liens[Number(c.id)];
        return l ? l.a + '--' + l.b : null;
      }
      const t = e && e.target && (e.target as Element).closest && (e.target as Element).closest('[data-cible]');
      return t ? t.getAttribute('data-cible') : (trouver(c.id) || ({} as ClasseUml)).nom;
    }

    function redessiner() {
      if (peinture) return;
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
      if (derniersSurlignages) appliquerSurlignage(derniersSurlignages);
    }

    function nomLibre(base: string): string {
      let i = 1;
      while (trouver(base + i)) i++;
      return base + i;
    }
    function nouvelleClasse(x: number, y: number) {
      const c: ClasseUml = {
        nom: nomLibre(ctx.options.objets ? tr('objet', 'object') : tr('Classe', 'Class')),
        genre: ctx.options.objets ? 'objet' : 'classe',
        type: ctx.options.objets ? tr('Classe', 'Class') : '',
        stereotype: '',
        attributs: [],
        methodes: [],
        x: A.disposition.aligner(x - 60),
        y: A.disposition.aligner(y - 30),
      };
      m.classes.push(c);
      dessinerTout();
      ctx.modifie(m, false); // entre dans l'historique à la validation du formulaire
      cv.selectionner({ type: 'noeud', id: c.nom });
      editerClasse(c.nom, null, function () {
        // formulaire annulé : la classe n'est pas créée
        m.classes.splice(m.classes.indexOf(c), 1);
        cv.selectionner(null, true);
        dessinerTout();
        ctx.modifie(m, false);
      });
    }

    function positionFormulaire(e: MouseEvent | null | undefined, id: string | number, type: string): Partial<Point> {
      if (e && e.clientX != null) return { x: e.clientX + 10, y: e.clientY + 10 };
      const el = cv.monde.querySelector(
        '[' + (type === 'lien' ? 'data-lien' : 'data-noeud') + '="' + CSS.escape(String(id)) + '"]',
      );
      if (!el) return {};
      const r = el.getBoundingClientRect();
      return { x: r.right + 8, y: r.top };
    }

    function editerClasse(id: string, e?: MouseEvent | null, surAnnuler?: () => void) {
      const c = trouver(id)!;
      if (!c) return;
      const pos = positionFormulaire(e, id, 'noeud');
      const membres = c.attributs.map(E().ecrireMembre).join('\n');
      const methodes = (c.methodes || []).map(E().ecrireMethode).join('\n');
      const objet = c.genre === 'objet';
      const champs: ChampFormulaire[] = objet
        ? [
            { nom: 'nom', libelle: tr("Nom de l'objet", 'Object name'), valeur: c.nom },
            { nom: 'type', libelle: tr('Classe', 'Class'), valeur: c.type },
            {
              nom: 'attributs',
              libelle: tr('Valeurs (une par ligne)', 'Values (one per line)'),
              type: 'zone',
              valeur: membres,
              lignes: Math.max(3, c.attributs.length + 1),
              placeholder: 'pleine = true',
            },
          ]
        : [
            { nom: 'nom', libelle: tr('Nom', 'Name'), valeur: c.nom },
            {
              nom: 'genre',
              libelle: tr('Genre', 'Kind'),
              type: 'choix',
              valeur: c.genre,
              options: tr(
                [
                  ['classe', 'Classe'],
                  ['abstraite', 'Classe abstraite'],
                  ['interface', 'Interface'],
                  ['enumeration', 'Énumération'],
                ],
                [
                  ['classe', 'Class'],
                  ['abstraite', 'Abstract class'],
                  ['interface', 'Interface'],
                  ['enumeration', 'Enumeration'],
                ],
              ),
            },
            {
              nom: 'attributs',
              libelle: tr('Attributs (un par ligne)', 'Attributes (one per line)'),
              type: 'zone',
              valeur: membres,
              lignes: Math.max(3, c.attributs.length + 1),
              aide: tr('nom : type [multiplicité] {PK}', 'name : type [multiplicity] {PK}'),
              placeholder: 'id : int {PK}\nnom : varchar',
            },
          ];
      if (ctx.options.methodes || methodes)
        champs.push({
          nom: 'methodes',
          libelle: tr('Méthodes (une par ligne)', 'Methods (one per line)'),
          type: 'zone',
          valeur: methodes,
          lignes: 2,
          placeholder: '+ age() : int',
        });
      A.formulaire.ouvrir<{ nom: string; type: string; genre: GenreClasse; attributs: string; methodes?: string }>(
        cv.racine,
        {
          x: pos.x,
          y: pos.y,
          titre: objet ? tr('Objet', 'Object') : tr('Classe', 'Class'),
          champs: champs,
          surAnnuler: surAnnuler,
          surValider: function (v) {
            const nom = v.nom.trim();
            if (!A.syntaxe.nomValide(nom) || /[-]/.test(nom))
              return tr(
                'Nom invalide : lettres, chiffres et _ seulement.',
                'Invalid name: letters, digits and _ only.',
              );
            const autre = trouver(nom);
            if (autre && autre !== c)
              return tr(
                "Une autre classe s'appelle déjà « " + nom + ' ».',
                'Another class is already called “' + nom + '”.',
              );
            if (objet && !A.syntaxe.nomValide(v.type.trim()))
              return tr(
                'Classe invalide : lettres, chiffres et _ seulement.',
                'Invalid class: letters, digits and _ only.',
              );
            const r = E().lireMembres(v.attributs + (v.methodes != null ? '\n' + v.methodes : ''), nom);
            if (r.erreurs.length) return r.erreurs[0].message;
            const ancien = c.nom;
            c.nom = nom;
            if (objet) c.type = v.type.trim();
            else c.genre = v.genre;
            c.attributs = r.attributs;
            c.methodes = r.methodes;
            if (ancien !== nom)
              m.liens.forEach(function (l) {
                if (l.a === ancien) l.a = nom;
                if (l.b === ancien) l.b = nom;
                if (l.classeAsso === ancien) l.classeAsso = nom;
              });
            dessinerTout();
            ctx.modifie(m, true);
          },
          surSupprimer: function () {
            cv.selectionner({ type: 'noeud', id: c.nom }, true);
            cv.options.surSupprimer!({ type: 'noeud', id: c.nom });
          },
          surFermer: function () {
            cv.racine.focus({ preventScroll: true });
          },
        },
      );
    }

    function editerLien(i: number, e?: MouseEvent) {
      const l = m.liens[i];
      if (!l) return;
      const pos = positionFormulaire(e, i, 'lien');
      const classes = [['', '(aucune)']].concat(
        m.classes.map(function (c) {
          return [c.nom, c.nom];
        }),
      );
      A.formulaire.ouvrir<{
        genre: GenreLienClasses;
        ma: string;
        ra: string;
        mb: string;
        rb: string;
        nom: string;
        sens: string;
        navigable: string;
        classeAsso: string;
      }>(cv.racine, {
        x: pos.x,
        y: pos.y,
        titre: tr('Lien ' + l.a + ' – ' + l.b, 'Link ' + l.a + ' – ' + l.b),
        champs: [
          {
            nom: 'genre',
            libelle: 'Type',
            type: 'choix',
            valeur: l.genre,
            options: tr(
              [
                ['association', 'Association'],
                ['composition', 'Composition (losange côté ' + l.a + ')'],
                ['agregation', 'Agrégation (losange côté ' + l.a + ')'],
                ['heritage', l.a + ' hérite de ' + l.b],
                ['realisation', l.a + ' réalise ' + l.b],
                ['dependance', l.a + ' dépend de ' + l.b],
              ],
              [
                ['association', 'Association'],
                ['composition', 'Composition (diamond on the ' + l.a + ' side)'],
                ['agregation', 'Aggregation (diamond on the ' + l.a + ' side)'],
                ['heritage', l.a + ' inherits from ' + l.b],
                ['realisation', l.a + ' realizes ' + l.b],
                ['dependance', l.a + ' depends on ' + l.b],
              ],
            ),
          },
          {
            nom: 'ma',
            libelle: tr('Multiplicité côté ' + l.a, 'Multiplicity on the ' + l.a + ' side'),
            valeur: l.ma,
            placeholder: '1, 0..1, *, 1..*',
          },
          { nom: 'ra', libelle: tr('Rôle côté ' + l.a, 'Role on the ' + l.a + ' side'), valeur: l.ra },
          {
            nom: 'mb',
            libelle: tr('Multiplicité côté ' + l.b, 'Multiplicity on the ' + l.b + ' side'),
            valeur: l.mb,
            placeholder: '1, 0..1, *, 1..*',
          },
          { nom: 'rb', libelle: tr('Rôle côté ' + l.b, 'Role on the ' + l.b + ' side'), valeur: l.rb },
          { nom: 'nom', libelle: tr("Nom de l'association", 'Association name'), valeur: l.nom },
          {
            nom: 'sens',
            libelle: tr('Sens de lecture', 'Reading direction'),
            type: 'choix',
            valeur: l.sens,
            options: [
              ['', tr('(aucun)', '(none)')],
              ['>', l.a + ' ▸ ' + l.b],
              ['<', l.a + ' ◂ ' + l.b],
            ],
          },
          {
            nom: 'navigable',
            libelle: tr('Navigabilité', 'Navigability'),
            type: 'choix',
            valeur: l.navigable,
            options: tr(
              [
                ['', '(dans les deux sens)'],
                ['b', 'vers ' + l.b],
                ['a', 'vers ' + l.a],
              ],
              [
                ['', '(both ways)'],
                ['b', 'towards ' + l.b],
                ['a', 'towards ' + l.a],
              ],
            ),
          },
          {
            nom: 'classeAsso',
            libelle: tr("Classe d'association", 'Association class'),
            type: 'choix',
            valeur: l.classeAsso,
            options: classes as [string, string][],
          },
        ],
        actions: [
          {
            libelle: tr('Inverser', 'Reverse'),
            action: function () {
              A.formulaire.fermer(false);
              let x = l.a;
              l.a = l.b;
              l.b = x;
              x = l.ma;
              l.ma = l.mb;
              l.mb = x;
              x = l.ra;
              l.ra = l.rb;
              l.rb = x;
              if (l.navigable) l.navigable = l.navigable === 'a' ? 'b' : 'a';
              if (l.sens) l.sens = l.sens === '>' ? '<' : '>';
              dessinerTout();
              ctx.modifie(m, true);
              editerLien(i);
            },
          },
        ],
        surValider: function (v) {
          const ok = function (t: string) {
            return !t.trim() || N.multiplicite(t);
          };
          if (!ok(v.ma) || !ok(v.mb))
            return tr(
              'Multiplicité invalide. Exemples : 1, 0..1, *, 1..*, 2..5.',
              'Invalid multiplicity. Examples: 1, 0..1, *, 1..*, 2..5.',
            );
          l.genre = v.genre;
          l.ma = v.ma.trim();
          l.ra = v.ra.trim();
          l.mb = v.mb.trim();
          l.rb = v.rb.trim();
          l.nom = v.nom.trim();
          l.sens = v.sens;
          l.navigable = v.genre === 'association' ? v.navigable : '';
          l.classeAsso = v.classeAsso;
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

    /* Barre d'outils de l'éditeur */
    let boutonLier: HTMLButtonElement | null = null,
      choixGenre: HTMLSelectElement | null = null;
    function majOutils() {
      if (boutonLier) boutonLier.classList.toggle('actif', cv.mode === 'lier');
    }
    function outils(): HTMLElement[] {
      if (ro) return [];
      const ajout = N.bouton(
        tr(ctx.options.objets ? '+ Objet' : '+ Classe', ctx.options.objets ? '+ Object' : '+ Class'),
        'petit',
        function () {
          const r = cv.svg.getBoundingClientRect(),
            p = cv.point({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 3 });
          const rects = rectangles(m),
            q = A.disposition.placeLibre(
              p,
              Object.keys(rects).map(function (k) {
                return rects[k];
              }),
              75,
              45,
              170,
              110,
            );
          nouvelleClasse(q.x, q.y);
        },
        tr(
          ctx.options.objets
            ? 'Ajouter un objet (ou double-clic sur le fond)'
            : 'Ajouter une classe (ou double-clic sur le fond)',
          ctx.options.objets
            ? 'Add an object (or double-click the background)'
            : 'Add a class (or double-click the background)',
        ),
      );
      choixGenre = N.el('select', 'atelier-choix');
      tr(
        [
          ['association', 'Association'],
          ['composition', 'Composition'],
          ['agregation', 'Agrégation'],
          ['heritage', 'Héritage'],
          ['realisation', 'Réalisation'],
          ['dependance', 'Dépendance'],
        ],
        [
          ['association', 'Association'],
          ['composition', 'Composition'],
          ['agregation', 'Aggregation'],
          ['heritage', 'Inheritance'],
          ['realisation', 'Realization'],
          ['dependance', 'Dependency'],
        ],
      ).forEach(function (o) {
        const opt = N.el('option', null, o[1]);
        opt.value = o[0];
        choixGenre!.appendChild(opt);
      });
      choixGenre.setAttribute('aria-label', tr('Type du prochain lien', 'Type of the next link'));
      choixGenre.addEventListener('change', function () {
        genreLien = choixGenre!.value as GenreLienClasses;
        cv.definirMode('lier');
        majOutils();
      });
      boutonLier = N.bouton(
        tr('Relier', 'Link'),
        'petit',
        function () {
          cv.definirMode(cv.mode === 'lier' ? 'normal' : 'lier');
          majOutils();
        },
        tr(
          'Relier deux classes : glisser de la première à la seconde',
          'Link two classes: drag from the first to the second',
        ),
      );
      return [ajout, choixGenre, boutonLier];
    }

    /* Surlignage des cibles (erreurs, écarts, remarques) */
    let derniersSurlignages: SurlignageVue[] | null = null;
    function elementsCible(cible: string | null | undefined): Element[] {
      if (!cible) return [];
      const t = String(cible);
      if (t.indexOf('--') > 0) {
        const p = t
          .split('--')
          .map(function (x) {
            return x.trim().toLowerCase();
          })
          .sort()
          .join('~');
        return Array.prototype.slice.call(cv.monde.querySelectorAll('[data-paire="' + CSS.escape(p) + '"]'));
      }
      const membre = Array.prototype.filter.call(cv.monde.querySelectorAll('[data-cible]'), function (e) {
        return e.getAttribute('data-cible').toLowerCase() === t.toLowerCase();
      });
      if (membre.length) return membre;
      const nom = t.split('.')[0];
      return Array.prototype.slice.call(cv.monde.querySelectorAll('[data-noeud="' + CSS.escape(nom) + '"]')).concat(
        Array.prototype.filter.call(cv.monde.querySelectorAll('[data-noeud]'), function (e) {
          return (
            e.getAttribute('data-noeud').toLowerCase() === nom.toLowerCase() && e.getAttribute('data-noeud') !== nom
          );
        }),
      );
    }
    function appliquerSurlignage(liste: SurlignageVue[]) {
      cv.surligner(
        liste.map(function (s) {
          return { classe: s.classe, elements: elementsCible(s.cible) };
        }),
      );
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
            cv.ajuster(1);
          });
        }
        if (place) ctx.modifie(m, false);
      },
      outils: outils,
      surligner: function (liste) {
        derniersSurlignages = liste;
        appliquerSurlignage(liste);
      },
      effacerSurlignage: function () {
        derniersSurlignages = null;
        cv.effacerSurlignage();
      },
      reorganiser: function () {
        if (!m) return;
        placer(m, true);
        dessinerTout();
        ctx.modifie(m, true);
        requestAnimationFrame(function () {
          cv.ajuster(1);
        });
      },
      ajuster: function () {
        cv.ajuster(1);
      },
      focus: function () {
        cv.racine.focus();
      },
    };
  }

  /* Rendu statique (solution, revue d'un quiz, impression) ---------------------------------- */

  function statique(modele: ModeleClasses): Element {
    const m = N.copie(modele);
    placer(m, false);
    const svg = N.svg('svg', { class: 'atelier-svg statique', role: 'img' });
    const g = N.svg('g', null, svg);
    const rects = dessiner(g, m, false);
    const b = cadre(rects, m);
    svg.setAttribute('viewBox', b.x + ' ' + b.y + ' ' + b.l + ' ' + b.h);
    svg.setAttribute('width', String(Math.round(b.l)));
    return svg;
  }

  A.vues.classes = {
    creer: creer,
    statique: statique,
    reorganisable: true,
    get aideVide() {
      return A.tr(
        'Double-cliquer sur le fond pour ajouter une classe, ou écrire dans la vue texte.',
        'Double-click the background to add a class, or write in the text view.',
      );
    },
  };
})(window.Atelier as Atelier);
