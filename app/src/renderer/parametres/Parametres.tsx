// Page des paramètres de l'application installée (en React depuis 2.15.0) : langue, aide, mises
// à jour, affichage, arrière-plan, fenêtre au lancement, raccourcis, assistant des quiz, IA
// préférées, connexions à Claude, ChatGPT et Gemini, modèles, profils, dossier des données,
// synchronisation, administration, à propos. Textes : dictionnaires de src/shared/i18n (clés
// « p. »).
//
// Les paramètres sont posés par-dessus la page des cours (2.6.2) : la croix, Échap (sauf pendant
// un dialogue, qui se ferme d'abord) et un clic sur le voile les referment.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType } from 'react';

import type { InfoApp, ModificationReglages, ReglagesPublics, TextesLangue } from '../../shared/api';
import { Dialogues } from '../commun/dialogues';
import { Bouton, Etat } from '../commun/elements';
import { Icone } from '../commun/Icone';
import { Notes } from '../commun/notes';
import { useSommaireRepliable } from '../commun/sommaire';
import { t } from '../commun/textes';
import { CarteAssistant, CarteIaPreferees, CarteModeles } from './cartes/Assistants';
import { CarteClaude, CarteFournisseur } from './cartes/Connexions';
import { CarteFenetre } from './cartes/Fenetre';
import {
  CarteAffichage,
  CarteAide,
  CarteAPropos,
  CarteArrierePlan,
  CarteDonnees,
  CarteLangue,
} from './cartes/Generales';
import { CarteMisesAJour } from './cartes/MisesAJour';
import { CarteAdministration, CarteProfils, CarteSynchro } from './cartes/Profils';
import { CarteRaccourcis } from './cartes/Raccourcis';
import { api, Contexte, type ContexteParametres } from './contexte';

const CarteChatGpt = () => <CarteFournisseur f="codex" />;
const CarteGemini = () => <CarteFournisseur f="gemini" />;

// Sections, dans l'ordre des cartes : id de la carte, clé de son lien de navigation, carte
const SECTIONS: [string, string, ComponentType][] = [
  ['langue', 'p.nav.langue', CarteLangue],
  ['aide', 'p.nav.aide', CarteAide],
  ['mises-a-jour', 'p.nav.maj', CarteMisesAJour],
  ['affichage', 'p.nav.echelle', CarteAffichage],
  ['arriere-plan', 'p.nav.arriere', CarteArrierePlan],
  ['fenetre', 'p.nav.fenetre', CarteFenetre],
  ['raccourcis', 'p.nav.raccourcis', CarteRaccourcis],
  ['assistant', 'p.nav.assistant', CarteAssistant],
  ['preferees', 'p.nav.preferees', CarteIaPreferees],
  ['claude', 'p.nav.claude', CarteClaude],
  ['claude-modeles', 'p.nav.modeles', CarteModeles],
  ['chatgpt', 'p.nav.chatgpt', CarteChatGpt],
  ['gemini', 'p.nav.gemini', CarteGemini],
  ['profil', 'p.nav.profil', CarteProfils],
  ['donnees', 'p.nav.donnees', CarteDonnees],
  ['synchro', 'p.nav.synchro', CarteSynchro],
  ['administration', 'p.nav.admin', CarteAdministration],
  ['a-propos', 'p.nav.apropos', CarteAPropos],
];

/* Rangement en colonnes, sans trous (même logique que les blocs de l'accueil) :
   1 colonne sous 860 px de panneau, puis autant de colonnes d'au moins 440 px que
   la largeur en permet (4 au plus, sur un très grand écran : 2.14.0). L'ordre est gardé ; une
   carte large prend toute la ligne, et la dernière petite carte d'une ligne incomplète s'élargit
   jusqu'au bord. Toutes les cartes d'une ligne ont la même hauteur. */
const LARGEUR_MIN_CARTE = 440;
const COLONNES_MAX = 4;

/** Largeur (en colonnes) de chaque carte, `larges` dans l'ordre des cartes. */
export function plan(larges: boolean[], n: number): number[] {
  const tailles = larges.map((l) => (l ? n : 1));
  let pris = 0;
  const finirLigne = (fin: number) => {
    if (pris > 0 && pris < n) tailles[fin] = (tailles[fin] ?? 1) + n - pris;
    pris = 0;
  };
  larges.forEach((large, i) => {
    if (large) {
      finirLigne(i - 1);
      return;
    }
    if (pris === n) pris = 0;
    pris += 1;
    if (i === larges.length - 1 || larges[i + 1]) finirLigne(i);
  });
  return tailles;
}

export function Parametres({
  textes,
  info,
  reglages: initiaux,
}: {
  textes: TextesLangue;
  info: InfoApp;
  reglages: ReglagesPublics;
}) {
  const [reglages, setReglages] = useState(initiaux);
  const [redemarrage, setRedemarrage] = useState(false);
  const [liensCaches, setLiensCaches] = useState<Set<string>>(() => new Set(['preferees']));
  const [replie, basculerSommaire] = useSommaireRepliable('ula-parametres-sommaire-replie');
  const panneau = useRef<HTMLDivElement>(null);
  const defilement = useRef<HTMLDivElement>(null);
  const cartes = useRef<HTMLElement>(null);

  const enregistrer = useCallback(async (partiel: ModificationReglages) => {
    const r = await api.modifier(partiel);
    setReglages(r);
    return r;
  }, []);
  const proposerRedemarrage = useCallback(() => {
    setRedemarrage((deja) => {
      if (!deja) requestAnimationFrame(() => defilement.current?.scrollTo({ top: 0 }));
      return true;
    });
  }, []);
  const lienVisible = useCallback((id: string, visible: boolean) => {
    setLiensCaches((avant) => {
      if (avant.has(id) === !visible) return avant;
      const apres = new Set(avant);
      if (visible) apres.delete(id);
      else apres.add(id);
      return apres;
    });
  }, []);
  const contexte: ContexteParametres = useMemo(
    () => ({ textes, info, reglages, enregistrer, proposerRedemarrage, lienVisible }),
    [textes, info, reglages, enregistrer, proposerRedemarrage, lienVisible],
  );

  /* -- Fermeture ------------------------------------------------------------------- */

  const fermee = useRef(false);
  const [fermeture, setFermeture] = useState(false);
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
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      fermer();
    };
    window.addEventListener('keydown', clavier);
    return () => window.removeEventListener('keydown', clavier);
  }, [fermer]);

  /* -- Rangement en colonnes --------------------------------------------------------- */

  const dernierPlan = useRef('');
  const ranger = useCallback(() => {
    const grille = cartes.current;
    const p = panneau.current;
    if (!grille || !p) return;
    const liste = [...grille.children].filter(
      (c): c is HTMLElement => c instanceof HTMLElement && c.classList.contains('carte') && !c.hidden,
    );
    let n = 1;
    if (p.clientWidth >= 860) {
      const ecart = parseFloat(getComputedStyle(grille).columnGap) || 16;
      n = Math.max(1, Math.min(COLONNES_MAX, Math.floor((grille.clientWidth + ecart) / (LARGEUR_MIN_CARTE + ecart))));
    }
    const tailles = plan(
      liste.map((c) => c.classList.contains('large')),
      n,
    );
    const cle = n + ':' + tailles.join(',') + ':' + liste.length;
    if (cle === dernierPlan.current) return;
    dernierPlan.current = cle;
    grille.style.setProperty('--colonnes', String(n));
    liste.forEach((c, i) => {
      c.style.gridColumn = `span ${tailles[i]}`;
    });
  }, []);
  useLayoutEffect(() => {
    ranger();
  });
  useEffect(() => {
    const grille = cartes.current;
    if (!grille) return;
    // Rangement à l'image suivante : fait dans le rappel, il change la taille observée et le
    // navigateur signale une boucle (« ResizeObserver loop completed… », au changement d'échelle)
    const observateur = new ResizeObserver(() => requestAnimationFrame(ranger));
    observateur.observe(grille);
    // Carte affichée ou masquée après coup (IA préférées)
    const changement = () => {
      dernierPlan.current = '';
      ranger();
    };
    document.addEventListener('cartes:changement', changement);
    return () => {
      observateur.disconnect();
      document.removeEventListener('cartes:changement', changement);
    };
  }, [ranger]);

  /* -- Navigation : sur le côté dès 860 px de panneau, section courante surlignée ------- */

  const [courante, setCourante] = useState(SECTIONS[0]?.[0] ?? '');
  const visibles = SECTIONS.filter(([id]) => !liensCaches.has(id));
  const ids = useRef<string[]>([]);
  ids.current = visibles.map(([id]) => id);
  const sectionCourante = useCallback(() => {
    const d = defilement.current;
    if (!d) return;
    const seuil = d.getBoundingClientRect().top + 60;
    // La carte passée sous le haut de la fenêtre la plus basse ; sur une même ligne de cartes,
    // la première
    let courant = ids.current[0] ?? '';
    let haut = -Infinity;
    for (const id of ids.current) {
      const el = document.getElementById(id);
      const top = el ? el.getBoundingClientRect().top : Infinity;
      if (top <= seuil && top > haut + 1) {
        courant = id;
        haut = top;
      }
    }
    // En bas de page : la dernière section
    if (d.clientHeight + d.scrollTop >= d.scrollHeight - 4) courant = ids.current[ids.current.length - 1] ?? courant;
    setCourante(courant);
  }, []);

  useEffect(() => {
    const d = defilement.current;
    const grille = cartes.current;
    if (!d || !grille) return;
    let attente = false;
    const defiler = () => {
      if (attente) return;
      attente = true;
      requestAnimationFrame(() => {
        attente = false;
        sectionCourante();
      });
    };
    d.addEventListener('scroll', defiler, { passive: true });
    window.addEventListener('resize', sectionCourante);

    // Section demandée (lien de la documentation, notification…) : les cartes se remplissent
    // après coup (profils, synchronisation…), elle est donc gardée en haut pendant un instant,
    // sauf si l'utilisateur fait défiler lui-même
    let cible: HTMLElement | null = null;
    let finCible = 0;
    const montrer = () => cible && cible.scrollIntoView({ behavior: 'instant', block: 'start' });
    const aller = (section: string) => {
      const el = section ? document.getElementById(section) : null;
      if (el) {
        cible = el;
        finCible = Date.now() + 2000;
        montrer();
      }
      sectionCourante();
    };
    const observateur = new ResizeObserver(() => {
      if (cible && Date.now() < finCible) requestAnimationFrame(montrer);
      else cible = null;
    });
    observateur.observe(grille);
    const oublier = () => {
      cible = null;
    };
    for (const ev of ['wheel', 'keydown', 'pointerdown']) window.addEventListener(ev, oublier, { passive: true });
    aller(location.hash.slice(1));
    api.surSection(aller);
    return () => {
      d.removeEventListener('scroll', defiler);
      window.removeEventListener('resize', sectionCourante);
      observateur.disconnect();
      for (const ev of ['wheel', 'keydown', 'pointerdown']) window.removeEventListener(ev, oublier);
    };
  }, [sectionCourante]);

  const libelleVolet = t(replie ? 'commun.afficherSommaire' : 'commun.masquerSommaire');
  return (
    <Contexte value={contexte}>
      <div className="voile" id="voile" onClick={fermer}></div>
      <div
        className="panneau"
        id="panneau"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre"
        aria-label={t('p.titre')}
        ref={panneau}
      >
        <header className="entete">
          <button
            type="button"
            className="bouton-volet"
            id="volet"
            aria-controls="sections"
            aria-label={libelleVolet}
            title={libelleVolet}
            aria-expanded={!replie}
            onClick={basculerSommaire}
          >
            <Icone nom="volet" taille={20} />
          </button>
          <img src="../../../resources/icone.png" alt="" width="40" height="40" />
          <div className="entete-texte">
            <h1 id="titre">{t('p.titre')}</h1>
            <p className="discret" id="sous-titre">
              {`Universal Learn Academy ${info.version}${info.installee ? '' : ' ' + t('p.developpement')} · Electron ${info.electron}`}
            </p>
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
          <nav className="sommaire" id="sections" aria-label={t('p.nav.aria')}>
            {SECTIONS.map(([id, cle]) => (
              <a
                key={id}
                href={'#' + id}
                hidden={liensCaches.has(id)}
                className={courante === id ? 'actif' : undefined}
                aria-current={courante === id ? 'location' : undefined}
              >
                {t(cle)}
              </a>
            ))}
          </nav>
          <div className="defilement" id="defilement" ref={defilement}>
            <main id="cartes" ref={cartes}>
              {redemarrage ? (
                <div className="carte large">
                  <Etat genre="alerte">{t('p.redemarrage.texte')}</Etat>
                  <div className="ligne">
                    <Bouton genre="principal" onClick={() => void api.redemarrer()}>
                      {t('p.redemarrage.maintenant')}
                    </Bouton>
                    <Bouton genre="leger" onClick={() => setRedemarrage(false)}>
                      {t('commun.plusTard')}
                    </Bouton>
                  </div>
                </div>
              ) : null}
              {SECTIONS.map(([id, , Carte]) => (
                <Carte key={id} />
              ))}
            </main>
          </div>
        </div>
        <Notes />
      </div>
      <Dialogues />
    </Contexte>
  );
}
