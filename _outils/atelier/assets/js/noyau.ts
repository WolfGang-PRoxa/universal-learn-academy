/* ==========================================================================
   Atelier · noyau (Atelier.noyau)
   --------------------------------------------------------------------------
   Outils communs à tous les éditeurs : noms comparables, multiplicités,
   messages de contrôle, copies, distance d'édition, score F1. Les fonctions
   de construction du DOM (el, svg) ne touchent au document qu'à l'appel :
   ce module se charge aussi dans Node (vérificateur, tests).
   ========================================================================== */
(function (A: Atelier) {
  'use strict';

  /* Langue de l'interface -------------------------------------------------- */

  // Celle de l'application installée (cours.js : window.ulaLangueCourante), sinon le
  // français (navigateur seul, lancer.bat, Node). Les messages de l'atelier sont écrits
  // en paire : tr("texte français", "English text"). Le contenu des TD (consignes,
  // solutions, syntaxe des éditeurs) reste dans sa langue.
  function langue() {
    const w: Partial<Window> = typeof window !== 'undefined' ? window : {};
    return typeof w.ulaLangueCourante === 'function' && w.ulaLangueCourante() === 'en' ? 'en' : 'fr';
  }
  function tr<T = string>(fr: T, en: T): T {
    return langue() === 'en' ? en : fr;
  }
  A.langue = langue;
  A.tr = tr;

  // Nom de l'assistant IA choisi dans les réglages du serveur local (outil de quiz :
  // Claude, ChatGPT ou Gemini) ; Claude sans serveur
  A.nomIa = function () {
    const q = typeof window !== 'undefined' ? window.QuizApp : null;
    return q && q.connexion && q.connexion.assistant ? q.connexion.assistant().nom : 'Claude';
  };

  /* Textes ------------------------------------------------------------------ */

  // Retire les accents : on filtre les signes diacritiques après décomposition
  function sansAccents(t: unknown) {
    return String(t)
      .normalize('NFD')
      .split('')
      .filter(function (c) {
        const k = c.charCodeAt(0);
        return k < 0x300 || k > 0x36f;
      })
      .join('');
  }

  // Nom comparable : casse, accents, séparateurs et pluriel simple ignorés
  // (« Vendeur·ses », « vendeurs », « Vendeur » donnent tous « vendeur »)
  function cle(nom: unknown) {
    let t = sansAccents(String(nom == null ? '' : nom))
      .toLowerCase()
      .replace(/[·•.]\s*(se|ses|e|es|s)\b/g, '')
      .replace(/[^a-z0-9]+/g, '');
    if (t.length > 3 && /[sx]$/.test(t) && !/(ss|us|is)$/.test(t)) t = t.slice(0, -1);
    return t;
  }

  // Texte d'un champ JSON : une chaîne, ou une liste de lignes
  function lignesDe(v: unknown) {
    if (v == null) return '';
    return Array.isArray(v) ? v.join('\n') : String(v);
  }

  function copie<T>(o: T): T {
    return o == null ? o : JSON.parse(JSON.stringify(o));
  }

  function echapper(t: unknown) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c];
    });
  }

  // Distance d'édition (Levenshtein), pour repérer une faute de frappe dans un nom
  function distance(a: string | number | null | undefined, b: string | number | null | undefined) {
    a = String(a);
    b = String(b);
    if (a === b) return 0;
    let prec = [],
      cour,
      i,
      j;
    for (j = 0; j <= b.length; j++) prec[j] = j;
    for (i = 1; i <= a.length; i++) {
      cour = [i];
      for (j = 1; j <= b.length; j++) {
        cour[j] = Math.min(prec[j] + 1, cour[j - 1] + 1, prec[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prec = cour;
    }
    return prec[b.length];
  }

  // Deux noms sont-ils « presque » identiques (faute de frappe, pluriel) ?
  function voisins(a: unknown, b: unknown) {
    const x = cle(a),
      y = cle(b);
    if (!x || !y) return false;
    if (x === y) return true;
    return Math.max(x.length, y.length) >= 5 && distance(x, y) <= 1;
  }

  /* Multiplicités UML ------------------------------------------------------------ */

  // « 1 », « 0..1 », « * », « 1..* », « 2..5 », « n » (= *) -> { min, max } (max Infinity) ou null
  function multiplicite(texte: unknown): Multiplicite | null {
    if (texte == null) return null;
    const t = String(texte).trim().replace(/\s+/g, '').replace(/…/g, '..');
    if (!t) return null;
    const inf = function (x: string) {
      return x === '*' || x === 'n' || x === 'N';
    };
    let m = t.match(/^(\d+|\*|n|N)$/);
    if (m) return inf(m[1]) ? { min: 0, max: Infinity } : { min: Number(m[1]), max: Number(m[1]) };
    m = t.match(/^(\d+)\.\.(\d+|\*|n|N)$/);
    if (!m) return null;
    const min = Number(m[1]),
      max = inf(m[2]) ? Infinity : Number(m[2]);
    if (max < min || max === 0) return null;
    return { min: min, max: max };
  }

  // Forme canonique d'une multiplicité valide : « * », « 1 », « 0..1 », « 1..* »…
  function multNormale(texte: unknown) {
    const m = multiplicite(texte);
    if (!m) return texte == null ? '' : String(texte).trim();
    if (m.min === 0 && m.max === Infinity) return '*';
    if (m.min === m.max) return String(m.min);
    return m.min + '..' + (m.max === Infinity ? '*' : m.max);
  }

  /* Messages de contrôle et écarts ---------------------------------------------- */

  // niveau : "erreur" | "attention" | "info" ; cible : chaîne qui désigne un élément
  function message(niveau: NiveauControle, texte: string, cible?: string | null) {
    const m: MessageControle = { niveau: niveau, message: texte };
    if (cible) m.cible = cible;
    return m;
  }
  // nature : "manque" (dans la solution, pas chez l'étudiant), "exces", "different"
  function ecart(nature: NatureEcart, texte: string, cible?: string | null) {
    const e: Ecart = { nature: nature, message: texte };
    if (cible) e.cible = cible;
    return e;
  }

  // Score F1 entre deux ensembles de faits (chaînes) : { score, communs, manquants, exces }
  // Une remarque posée sur la cible a vise-t-elle l'élément attendu x ? Même élément (sans casse ni
  // accents), même lien dans un sens ou dans l'autre (« A--B », « B--A »), ou remarque posée sur la
  // classe d'un attribut attendu (« Film » pour « Film.Genre »). Une cible attendue vide est toujours trouvée.
  function memeCible(a: string | null | undefined, x: string | null | undefined) {
    function norme(t: unknown) {
      return sansAccents(String(t == null ? '' : t))
        .toLowerCase()
        .replace(/\s+/g, '');
    }
    a = norme(a);
    x = norme(x);
    if (!x || a === x) return true;
    const la = a.split('--'),
      lx = x.split('--');
    if (la.length === 2 && lx.length === 2) return la[0] === lx[1] && la[1] === lx[0];
    return lx.length === 1 && x.indexOf('.') > 0 && a === x.split('.')[0];
  }

  // poids (facultatif) : { préfixe: poids } ; le préfixe d'un fait est ce qui précède le premier « | »
  function f1(
    faitsEtudiant: Iterable<string>,
    faitsSolution: Iterable<string>,
    poids?: Record<string, number>,
  ): ResultatF1 {
    const a = new Set(faitsEtudiant),
      b = new Set(faitsSolution);
    const communs: string[] = [],
      manquants: string[] = [],
      exces: string[] = [];
    b.forEach(function (f) {
      (a.has(f) ? communs : manquants).push(f);
    });
    a.forEach(function (f) {
      if (!b.has(f)) exces.push(f);
    });
    if (!b.size && !a.size) return { score: 1, communs: communs, manquants: manquants, exces: exces };
    function somme(ens: string[] | Set<string>) {
      let s = 0;
      ens.forEach(function (f) {
        const w = poids && poids[f.split('|')[0]];
        s += w == null ? 1 : w;
      });
      return s;
    }
    const c = somme(communs),
      sa = somme(a),
      sb = somme(b);
    const p = sa ? c / sa : 0,
      r = sb ? c / sb : 0;
    return { score: p + r ? (2 * p * r) / (p + r) : 0, communs: communs, manquants: manquants, exces: exces };
  }

  // Associe les éléments de deux listes par leur nom (clé exacte, puis nom voisin).
  // Renvoie { paires: [[a, b]], seulsA: [a], seulsB: [b] } ; nom(x) donne le nom.
  function apparier<T, U>(listeA: T[], listeB: U[], nom: (x: T | U) => string, similarite?: (a: T, b: U) => number) {
    const restantsB = listeB.slice(),
      paires: [T, U][] = [];
    let seulsA: T[] = [];
    listeA.forEach(function (a) {
      const i = restantsB.findIndex(function (b) {
        return cle(nom(b)) === cle(nom(a));
      });
      if (i >= 0) {
        paires.push([a, restantsB[i]]);
        restantsB.splice(i, 1);
      } else seulsA.push(a);
    });
    // Seconde passe : nom voisin, puis similarité de contenu fournie par l'éditeur
    seulsA = seulsA.filter(function (a) {
      let i = restantsB.findIndex(function (b) {
        return voisins(nom(a), nom(b));
      });
      if (i < 0 && similarite) {
        let meilleur = -1,
          score = 0.5;
        restantsB.forEach(function (b, k) {
          const s = similarite(a, b);
          if (s > score) {
            score = s;
            meilleur = k;
          }
        });
        i = meilleur;
      }
      if (i >= 0) {
        paires.push([a, restantsB[i]]);
        restantsB.splice(i, 1);
        return false;
      }
      return true;
    });
    return { paires: paires, seulsA: seulsA, seulsB: restantsB };
  }

  /* Travail fait sur papier ------------------------------------------------------- */

  // Champ « papier » d'un atelier : la réponse écrite sur papier, dans la syntaxe texte de l'éditeur
  // (texte ou tableau de lignes), ou { texte, source, date, note }. Renvoie l'état enregistrable de ce
  // travail (celui d'un fichier td_results/), les erreurs de syntaxe et la note sur la copie.
  function travailPapier(ed: Editeur, papier: TravailPapierSource, options?: OptionsAtelier) {
    const p =
      papier && typeof papier === 'object' && !Array.isArray(papier)
        ? papier
        : ({ texte: papier } as Exclude<TravailPapierSource, string | string[]>);
    const texte = lignesDe(p.texte);
    const r = ed.lire(texte, options || {});
    const ecrit = ed.ecrire(r.modele, options || {});
    const date = p.date ? new Date(p.date) : null;
    return {
      etat: {
        editeur: ed.nom,
        modele: r.modele,
        texte: texte !== ecrit ? texte : null,
        resume: ed.estVide(r.modele) ? 'vide' : 'commencé',
        maj: date && !isNaN(date.getTime()) ? date.toISOString() : '',
        papier: { source: p.source || '', date: p.date || '' },
      },
      erreurs: r.erreurs,
      note: p.note || '',
    };
  }

  function pluriel(n: number, mot: string, motPluriel?: string) {
    if (langue() === 'en') {
      if (n === 1) return n + ' ' + mot;
      return (
        n +
        ' ' +
        (motPluriel ||
          (/(s|x|z|ch|sh)$/.test(mot) ? mot + 'es' : /[^aeiou]y$/.test(mot) ? mot.slice(0, -1) + 'ies' : mot + 's'))
      );
    }
    if (n <= 1) return n + ' ' + mot;
    return n + ' ' + (motPluriel || (/[sxz]$/.test(mot) ? mot : /(au|eu)$/.test(mot) ? mot + 'x' : mot + 's'));
  }

  /* DOM (navigateur seulement) --------------------------------------------------- */

  const NS_SVG = 'http://www.w3.org/2000/svg';

  function el<K extends keyof HTMLElementTagNameMap>(
    balise: K,
    classe?: string | null,
    texte?: unknown,
  ): HTMLElementTagNameMap[K];
  function el(balise: string, classe?: string | null, texte?: unknown): HTMLElement;
  function el(balise: string, classe?: string | null, texte?: unknown) {
    const e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte != null) e.textContent = texte as string;
    return e;
  }
  function svg<K extends keyof SVGElementTagNameMap>(
    balise: K,
    attributs?: Record<string, unknown> | null,
    parent?: Element | null,
  ): SVGElementTagNameMap[K];
  function svg(balise: string, attributs?: Record<string, unknown> | null, parent?: Element | null): SVGElement;
  function svg(balise: string, attributs?: Record<string, unknown> | null, parent?: Element | null) {
    const e = document.createElementNS(NS_SVG, balise);
    if (attributs)
      Object.keys(attributs).forEach(function (k) {
        if (attributs[k] != null) e.setAttribute(k, attributs[k] as string);
      });
    if (parent) parent.appendChild(e);
    return e;
  }
  function texteSvg(
    parent: Element | null,
    x: number,
    y: number,
    contenu: unknown,
    classe?: string | null,
    ancre?: string | null,
  ) {
    const t = svg('text', { x: x, y: y, class: classe || null, 'text-anchor': ancre || null }, parent);
    t.textContent = contenu as string;
    return t;
  }
  function bouton(
    texte: unknown,
    classe?: string | null,
    action?: ((e: MouseEvent) => void) | null,
    titre?: string | null,
  ) {
    const b = el('button', 'bouton' + (classe ? ' ' + classe : ''), texte);
    b.type = 'button';
    if (titre) {
      b.title = titre;
      b.setAttribute('aria-label', titre);
    }
    if (action) b.addEventListener('click', action);
    return b;
  }

  // Largeur d'un texte, mesurée avec la police réelle de la page (canvas hors écran)
  let mesureur: CanvasRenderingContext2D | null = null;
  // Rendu statique dans un cadre défilant : le SVG rétrécit avec la page, mais pas sous 65 % de
  // sa taille naturelle (au-delà, le texte devient illisible et le cadre défile)
  function cadreLisible(rendu: HTMLElement | SVGElement, classe?: string | null) {
    const d = el('div', 'atelier-rendu' + (classe ? ' ' + classe : ''));
    const w = rendu.getAttribute && Number(rendu.getAttribute('width'));
    if (w && rendu.tagName.toLowerCase() === 'svg') rendu.style.minWidth = Math.round(w * 0.65) + 'px';
    d.appendChild(rendu);
    return d;
  }

  function largeurTexte(texte: unknown, police: string) {
    if (typeof document === 'undefined') return String(texte).length * 7.5;
    if (!mesureur) mesureur = document.createElement('canvas').getContext('2d')!;
    mesureur.font = police;
    return mesureur.measureText(String(texte)).width;
  }
  function police(variable: string, taille: number, graisse?: number) {
    let f = 'system-ui, sans-serif';
    if (typeof document !== 'undefined') {
      const v = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
      if (v) f = v;
    }
    return (graisse || 400) + ' ' + taille + 'px ' + f;
  }

  // Petit émetteur d'événements
  function emetteur<T extends object>(objet: T & Partial<Emetteur>) {
    const auditeurs: Record<string, ((donnees: unknown) => void)[]> = {};
    objet.sur = function (nom, f) {
      (auditeurs[nom] = auditeurs[nom] || []).push(f as (donnees: unknown) => void);
      return objet as T & Emetteur;
    };
    objet.emettre = function (nom, donnees) {
      (auditeurs[nom] || []).forEach(function (f) {
        try {
          f(donnees);
        } catch (e) {
          console.error('[atelier]', e);
        }
      });
    };
    return objet as T & Emetteur;
  }

  A.noyau = {
    sansAccents: sansAccents,
    cle: cle,
    memeCible: memeCible,
    lignesDe: lignesDe,
    copie: copie,
    echapper: echapper,
    distance: distance,
    voisins: voisins,
    multiplicite: multiplicite,
    multNormale: multNormale,
    message: message,
    ecart: ecart,
    f1: f1,
    apparier: apparier,
    pluriel: pluriel,
    travailPapier: travailPapier,
    el: el,
    svg: svg,
    texteSvg: texteSvg,
    bouton: bouton,
    cadreLisible: cadreLisible,
    largeurTexte: largeurTexte,
    police: police,
    emetteur: emetteur,
  };
})(window.Atelier as Atelier);
