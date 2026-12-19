// Mise en forme du Markdown de la documentation (doc/contenu/<langue>/*.md).
// Sous-ensemble suffisant pour ces pages, sans dépendance : titres (avec ancres),
// paragraphes, listes (imbriquées par indentation), listes numérotées, blocs de code,
// citations (rendues en encadrés : « > **Note** … »), tableaux, filets, et en ligne :
// code, gras, italique, liens. Tout le texte est échappé.

/** Bloc de premier niveau de la page : son genre (balise, « hr »…) et son HTML. */
export interface Bloc {
  genre: string;
  html: string;
  /** Titres : ancre et contenu (sans la balise). */
  id?: string;
  contenu?: string;
}

export interface Rendu {
  html: string;
  /** Titres de niveau 2 (« Sur cette page »). */
  titres: { id: string; texte: string }[];
  blocs: Bloc[];
}

const echapper = (x: string): string =>
  x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Ancre d'un titre : minuscules sans accents, mots reliés par des tirets. */
export function ancre(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/`/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function enLigne(texte: string): string {
  // Le code d'abord, mis de côté pour que rien ne s'applique dedans
  const codes: string[] = [];
  let x = texte.replace(/`([^`]+)`/g, (_m, c: string) => {
    codes.push(c);
    return `\u0000${codes.length - 1}\u0000`;
  });
  x = echapper(x);
  x = x.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, t: string, href: string) => `<a href="${href}">${t}</a>`);
  x = x.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  x = x.replace(/(^|[^\w*])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>');
  x = x.replace(/(^|[^\w])_([^_\s][^_]*?)_(?!\w)/g, '$1<em>$2</em>');
  // Les bouts de code mis de côté sont repérés par des caractères NUL (\u0000), absents du texte
  // eslint-disable-next-line no-control-regex
  return x.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => `<code>${echapper(codes[Number(i)] ?? '')}</code>`);
}

function cellules(ligne: string): string[] {
  return ligne
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());
}

/** Liste (puces ou numéros), imbriquée selon l'indentation. */
function liste(lignes: string[]): string {
  const items: { niveau: number; ordonnee: boolean; texte: string }[] = [];
  for (const l of lignes) {
    const m = l.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    const dernier = items[items.length - 1];
    if (m) items.push({ niveau: (m[1] ?? '').length, ordonnee: /\d/.test(m[2] ?? ''), texte: m[3] ?? '' });
    else if (dernier) dernier.texte += ' ' + l.trim();
  }
  let i = 0;
  const item = (k: number) => items[k]!;
  function construire(niveau: number): string {
    const balise = item(i).ordonnee ? 'ol' : 'ul';
    let html = '';
    while (i < items.length && item(i).niveau >= niveau) {
      // Sous-liste : rangée dans l'élément précédent
      if (item(i).niveau > niveau) {
        html = html.replace(/<\/li>$/, '') + construire(item(i).niveau) + '</li>';
        continue;
      }
      html += `<li>${enLigne(item(i).texte)}</li>`;
      i++;
    }
    return `<${balise}>${html}</${balise}>`;
  }
  return items.length ? construire(item(0).niveau) : '';
}

/** HTML d'une page, ses blocs, et la liste de ses titres de niveau 2 (pour « Sur cette page »). */
export function rendre(md: string): Rendu {
  const lignes = md.split('\n');
  const blocs: Bloc[] = [];
  const sortie = {
    push: (html: string): void => {
      blocs.push({ genre: /^<(\w+)/.exec(html)?.[1] ?? '', html });
    },
  };
  const titres: Rendu['titres'] = [];
  let i = 0;
  const ligne = (k: number): string => lignes[k] ?? '';
  const vide = (l: string | undefined): boolean => !l || !l.trim();
  while (i < lignes.length) {
    const l = ligne(i);
    if (vide(l)) {
      i++;
      continue;
    }

    const bloc = l.match(/^```(\w*)/);
    if (bloc) {
      const code: string[] = [];
      i++;
      while (i < lignes.length && !/^```/.test(ligne(i))) code.push(ligne(i++));
      i++;
      sortie.push(
        `<pre><code${bloc[1] ? ` class="langage-${bloc[1]}"` : ''}>${echapper(code.join('\n'))}</code></pre>`,
      );
      continue;
    }

    const titre = l.match(/^(#{1,4})\s+(.+)$/);
    if (titre) {
      const n = (titre[1] ?? '').length;
      const brut = titre[2] ?? '';
      const id = ancre(brut);
      if (n === 2) titres.push({ id, texte: brut.replace(/`/g, '') });
      const contenu = enLigne(brut);
      blocs.push({ genre: `h${n}`, html: `<h${n} id="${id}">${contenu}</h${n}>`, id, contenu });
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,})\s*$/.test(l)) {
      sortie.push('<hr>');
      i++;
      continue;
    }

    if (/^>/.test(l)) {
      const contenu: string[] = [];
      while (i < lignes.length && /^>/.test(ligne(i))) contenu.push(ligne(i++).replace(/^>\s?/, ''));
      const texte = contenu.join('\n');
      const genre = /^\*\*(Attention|Warning|Important)/i.test(texte)
        ? 'attention'
        : /^\*\*(Astuce|Tip)/i.test(texte)
          ? 'astuce'
          : 'info';
      sortie.push(`<aside class="encadre ${genre}">${rendre(texte).html}</aside>`);
      continue;
    }

    if (/^\|/.test(l) && i + 1 < lignes.length && /^\|?\s*:?-{2,}/.test(ligne(i + 1))) {
      const tete = cellules(l);
      i += 2;
      const corps: string[][] = [];
      while (i < lignes.length && /^\|/.test(ligne(i))) corps.push(cellules(ligne(i++)));
      sortie.push(
        `<div class="tableau"><table><thead><tr>${tete.map((c) => `<th>${enLigne(c)}</th>`).join('')}</tr></thead><tbody>${corps.map((r) => `<tr>${r.map((c) => `<td>${enLigne(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
      );
      continue;
    }

    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const elements: string[] = [];
      while (
        i < lignes.length &&
        !vide(ligne(i)) &&
        (/^\s*([-*]|\d+\.)\s+/.test(ligne(i)) || /^\s{2,}\S/.test(ligne(i)))
      )
        elements.push(ligne(i++));
      sortie.push(liste(elements));
      continue;
    }

    const paragraphe: string[] = [];
    while (i < lignes.length && !vide(ligne(i)) && !/^(#{1,4}\s|```|>|\||\s*([-*]|\d+\.)\s+)/.test(ligne(i)))
      paragraphe.push(ligne(i++).trim());
    if (!paragraphe.length) {
      sortie.push(`<p>${enLigne(ligne(i++))}</p>`);
      continue;
    }
    sortie.push(`<p>${enLigne(paragraphe.join(' '))}</p>`);
  }
  return { html: blocs.map((b) => b.html).join('\n'), titres, blocs };
}
