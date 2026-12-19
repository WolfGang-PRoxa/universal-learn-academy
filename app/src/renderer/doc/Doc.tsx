// Documentation intégrée (2.6.0, en React depuis 2.15.0) : sommaire (guide d'utilisation,
// documentation technique), pages Markdown mises en forme par markdown.ts, recherche, et
// liens spéciaux dans les pages :
//   page:<id>[#ancre]     autre page de la documentation
//   parametres:<section>  paramètres de l'application, à la carte voulue
//   guide:                paramétrage guidé
//   https://…             navigateur du système

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import type { DocGroupe, DocResultat } from '../../shared/api';
import { Icone } from '../commun/Icone';
import { useSommaireRepliable } from '../commun/sommaire';
import { antiRebond, messageErreur, t } from '../commun/textes';
import { rendre, type Bloc } from './markdown';

const api = window.studies;

interface PageDoc {
  id: string;
  titre: string;
  groupe: string;
}

/** Ce que montre la zone de droite : une page, des résultats de recherche ou une erreur. */
type Contenu =
  | { genre: 'page'; id: string; ancre: string | null; markdown: string; numero: number }
  | { genre: 'recherche'; texte: string; resultats: DocResultat[] }
  | { genre: 'erreur'; message: string };

/**
 * Mise en page adaptative (2.14.2) : le texte d'une page est découpé en sections, une par titre
 * « ## » (l'introduction avant le premier titre en est une), rangées en colonnes fluides par
 * doc.css. Le titre reste au-dessus, sur toute la largeur. Les filets « --- » qui séparaient
 * les sections n'ont plus lieu d'être : chaque section est une carte.
 */
function decouper(blocs: Bloc[]): { titre: Bloc | null; sections: string[] } {
  let titre: Bloc | null = null;
  const sections: string[][] = [];
  for (const b of blocs) {
    if (b.genre === 'h1' && !titre) {
      titre = b;
      continue;
    }
    if (b.genre === 'hr') continue;
    if (b.genre === 'h2' || !sections.length) sections.push([]);
    sections[sections.length - 1]!.push(b.html);
  }
  return { titre, sections: sections.map((s) => s.join('')) };
}

const sansAccents = (x: string): string => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Extrait d'un résultat, mots cherchés surlignés. */
function surligner(texte: string, mots: string[]): ReactNode[] {
  const p = sansAccents(texte);
  const morceaux: ReactNode[] = [];
  let i = 0;
  while (i < texte.length) {
    const trouve = mots.find((m) => m && p.startsWith(m, i));
    if (trouve) {
      morceaux.push(<mark key={i}>{texte.slice(i, i + trouve.length)}</mark>);
      i += trouve.length;
    } else {
      const j = i;
      i++;
      while (i < texte.length && !mots.some((m) => m && p.startsWith(m, i))) i++;
      morceaux.push(texte.slice(j, i));
    }
  }
  return morceaux;
}

export function Doc({ groupes }: { groupes: DocGroupe[] }) {
  const ordre = useMemo<PageDoc[]>(
    () => groupes.flatMap((g) => g.pages.map((p) => ({ groupe: g.titre, ...p }))),
    [groupes],
  );
  const accueil = ordre[0]?.id ?? '';
  const [contenu, setContenu] = useState<Contenu | null>(null);
  const [recherche, setRecherche] = useState('');
  const [fermeture, setFermeture] = useState(false);
  const [replie, basculerSommaire] = useSommaireRepliable('ula-doc-sommaire-replie');
  const zone = useRef<HTMLElement>(null);
  const defilement = useRef<HTMLDivElement>(null);
  const champ = useRef<HTMLInputElement>(null);
  const courante = useRef<string | null>(null);
  const numero = useRef(0);

  const aller = useCallback(
    async (cible: string | null | undefined, { historique = true } = {}) => {
      const [id, ancre] = String(cible || accueil).split('#');
      const page = ordre.some((p) => p.id === id) ? (id as string) : accueil;
      let markdown: string;
      try {
        markdown = (await api.doc.page(page)).markdown;
      } catch (e) {
        setContenu({ genre: 'erreur', message: messageErreur(e) });
        return;
      }
      courante.current = page;
      if (historique) history.replaceState(null, '', '#' + page + (ancre ? '#' + ancre : ''));
      setContenu({ genre: 'page', id: page, ancre: ancre || null, markdown, numero: ++numero.current });
    },
    [accueil, ordre],
  );

  // Première page, page demandée par le processus principal, retour par l'adresse
  useEffect(() => {
    void aller(location.hash.slice(1) || accueil);
    const parAdresse = () => void aller(location.hash.slice(1), { historique: false });
    window.addEventListener('hashchange', parAdresse);
    const fin = api.doc.surAller((page) => void aller(page));
    return () => {
      window.removeEventListener('hashchange', parAdresse);
      fin();
    };
  }, [aller, accueil]);

  // Page affichée : à l'ancre demandée (ou en haut), le focus dans la page
  const numeroPage = contenu?.genre === 'page' ? contenu.numero : 0;
  useLayoutEffect(() => {
    if (!numeroPage || contenu?.genre !== 'page') return;
    const el = contenu.ancre && document.getElementById(contenu.ancre);
    if (el) el.scrollIntoView();
    else defilement.current?.scrollTo({ top: 0 });
    zone.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une fois par page affichée
  }, [numeroPage]);

  // Posée par-dessus la page des cours (2.7.0), comme les paramètres : la croix, Échap
  // (une fois la recherche vidée) et un clic sur le voile la referment.
  const fermee = useRef(false);
  const fermer = useCallback(() => {
    if (fermee.current) return;
    fermee.current = true;
    setFermeture(true);
    const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => void api.aide.fermer(), reduit ? 0 : 130);
  }, []);
  useEffect(() => {
    document.body.classList.toggle('fermeture', fermeture);
  }, [fermeture]);

  useEffect(() => {
    const clavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault();
        fermer();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        champ.current?.focus();
        champ.current?.select();
      }
    };
    window.addEventListener('keydown', clavier);
    return () => window.removeEventListener('keydown', clavier);
  }, [fermer]);

  // Liens : dans la page, le sommaire et les résultats de recherche
  useEffect(() => {
    const clic = (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!a) return;
      const href = a.getAttribute('href') ?? '';
      e.preventDefault();
      if (href.startsWith('page:')) {
        setRecherche('');
        void aller(href.slice(5));
      } else if (href.startsWith('parametres:')) void api.aide.parametres(href.slice(11) || undefined);
      else if (href.startsWith('guide:')) void api.aide.guide();
      else if (href.startsWith('#')) document.getElementById(href.slice(1))?.scrollIntoView();
      else if (/^https:\/\//i.test(href)) void api.doc.lien(href);
    };
    document.addEventListener('click', clic);
    return () => document.removeEventListener('click', clic);
  }, [aller]);

  /* -- Recherche ------------------------------------------------------------------ */

  const chercher = useMemo(
    () =>
      antiRebond(async (q: string) => {
        if (!q) {
          void aller(courante.current || accueil);
          return;
        }
        setContenu({ genre: 'recherche', texte: q, resultats: await api.doc.chercher(q) });
      }, 200),
    [aller, accueil],
  );

  function saisir(valeur: string) {
    setRecherche(valeur);
    chercher(valeur.trim());
  }

  /* -- Rendu ------------------------------------------------------------------------ */

  const libelleVolet = t(replie ? 'commun.afficherSommaire' : 'commun.masquerSommaire');
  const pageActive = contenu?.genre === 'page' ? contenu.id : null;

  return (
    <>
      <div className="voile" id="voile" onClick={fermer}></div>
      <div className="panneau" id="panneau" role="dialog" aria-modal="true" aria-label={t('d.titre')}>
        <header className="entete">
          <button
            type="button"
            className="bouton-volet"
            id="volet"
            aria-controls="sommaire"
            aria-label={libelleVolet}
            title={libelleVolet}
            aria-expanded={!replie}
            onClick={basculerSommaire}
          >
            <Icone nom="volet" taille={20} />
          </button>
          <img src="../../../resources/icone.png" alt="" width="40" height="40" />
          <div className="titres">
            <h1 id="titre">{t('d.titre')}</h1>
            <p className="discret" id="sous-titre">
              Universal Learn Academy
            </p>
          </div>
          <div className="outils-doc">
            <input
              ref={champ}
              className="saisie recherche"
              id="recherche"
              type="search"
              autoComplete="off"
              spellCheck={false}
              placeholder={t('d.rechercherIndice')}
              aria-label={t('d.rechercher')}
              value={recherche}
              onChange={(e) => saisir(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && recherche) {
                  e.preventDefault();
                  saisir('');
                }
              }}
            />
            <button type="button" className="bouton principal" id="guide" onClick={() => void api.aide.guide()}>
              <Icone nom="guide" taille={16} />
              {t('d.guide')}
            </button>
          </div>
          <button
            type="button"
            className="bouton-fermer"
            id="fermer"
            aria-label={t('commun.fermer')}
            title={t('p.fermerAide')}
            onClick={fermer}
          >
            <Icone nom="x" taille={20} />
          </button>
        </header>
        <div className="corps">
          <nav className="sommaire-doc" id="sommaire" aria-label={t('d.sommaire')}>
            {groupes.map((g) => (
              <section key={g.id}>
                <h2>{g.titre}</h2>
                <ul>
                  {g.pages.map((p) => (
                    <li key={p.id}>
                      <a
                        href={`page:${p.id}`}
                        data-page={p.id}
                        className={p.id === pageActive ? 'actif' : undefined}
                        aria-current={p.id === pageActive ? 'page' : undefined}
                      >
                        {p.titre}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </nav>
          <div className="defilement" id="defilement" ref={defilement}>
            <main className="page-doc" id="page" tabIndex={-1} ref={zone}>
              {contenu?.genre === 'page' && <Page contenu={contenu} ordre={ordre} accueil={accueil} />}
              {contenu?.genre === 'recherche' && <Resultats texte={contenu.texte} resultats={contenu.resultats} />}
              {contenu?.genre === 'erreur' && <p>{contenu.message}</p>}
            </main>
          </div>
        </div>
      </div>
    </>
  );
}

function Page({
  contenu,
  ordre,
  accueil,
}: {
  contenu: Extract<Contenu, { genre: 'page' }>;
  ordre: PageDoc[];
  accueil: string;
}) {
  const { titres, blocs } = useMemo(() => rendre(contenu.markdown), [contenu.markdown]);
  const { titre, sections } = decouper(blocs);
  const i = ordre.findIndex((p) => p.id === contenu.id);
  const lienPied = (p: PageDoc | undefined, classe: string, libelle: string) =>
    p ? (
      <a href={`page:${p.id}`} className={classe}>
        <span>{libelle}</span>
        {p.titre}
      </a>
    ) : null;
  return (
    <>
      {titre && <h1 id={titre.id} dangerouslySetInnerHTML={{ __html: titre.contenu ?? '' }} />}
      {/* Page d'accueil : appel au paramétrage guidé sous le titre */}
      {contenu.id === accueil && (
        <div className="appel-guide">
          <Icone nom="guide" taille={22} />
          <div>
            <strong>{t('d.appelTitre')}</strong>
            <p>{t('d.appelTexte')}</p>
          </div>
          <button type="button" className="bouton principal" onClick={() => void api.aide.guide()}>
            {t('d.appelBouton')}
          </button>
        </div>
      )}
      {/* Pages longues : « Sur cette page » */}
      {titres.length >= 4 && (
        <nav className="sur-page" aria-label={t('d.surPage')}>
          <strong>{t('d.surPage')}</strong>
          <ul>
            {titres.map((x) => (
              <li key={x.id}>
                <a href={'#' + x.id}>{x.texte}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {sections.length > 0 && (
        <div className="sections-doc">
          {sections.map((html, k) => (
            <section key={k} className="section-doc" dangerouslySetInnerHTML={{ __html: html }} />
          ))}
        </div>
      )}
      {/* Précédent et suivant */}
      <nav className="pied-doc">
        {lienPied(ordre[i - 1], 'precedent', '← ' + t('commun.precedent'))}
        {lienPied(ordre[i + 1], 'suivant', t('commun.suivant') + ' →')}
      </nav>
    </>
  );
}

function Resultats({ texte, resultats }: { texte: string; resultats: DocResultat[] }) {
  const mots = sansAccents(texte)
    .split(/\s+/)
    .filter((m) => m.length > 1);
  return (
    <>
      <h1>{t('d.resultats', { texte })}</h1>
      {resultats.length ? (
        <ul className="resultats">
          {resultats.map((r) => (
            <li key={r.id}>
              <a href={`page:${r.id}`}>
                <strong>{r.titre}</strong>
                <span>{r.groupe}</span>
                <span>{surligner(r.extrait, mots)}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="discret">{t('d.aucunResultat')}</p>
      )}
    </>
  );
}
