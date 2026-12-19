// Choix de la langue au premier lancement : une carte par langue, celle du système
// proposée (focus, mention « langue du système ») ; le titre et l'aide passent dans
// la langue de la carte survolée ou sélectionnée au clavier.

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';

import type { InfosChoixLangue, Langue as CodeLangue } from '../../shared/api';

// Textes de cette seule fenêtre, dans chaque langue proposée
const TEXTES: Record<CodeLangue, { titre: string; aide: string; detail: string; systeme: string }> = {
  fr: {
    titre: 'Choisir la langue',
    aide: 'Langue des menus, des paramètres, de l’accueil et de la documentation. Modifiable à tout moment dans Paramètres › Langue.',
    detail: 'Interface en français',
    systeme: 'Langue du système',
  },
  en: {
    titre: 'Choose your language',
    aide: 'Language of the menus, settings, home page and documentation. Can be changed at any time in Settings › Language.',
    detail: 'English interface',
    systeme: 'System language',
  },
};

const FLECHES: Record<string, number> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };

export function Langue() {
  const api = window.choixLangue;
  const [infos, setInfos] = useState<InfosChoixLangue | null>(null);
  const [montree, setMontree] = useState<CodeLangue>('fr');
  const page = useRef<HTMLElement>(null);
  const options = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let actif = true;
    void api.infos().then((d) => {
      if (!actif || !d) return;
      setInfos(d);
      setMontree(d.proposee);
    });
    return () => {
      actif = false;
    };
  }, [api]);

  const textes = TEXTES[montree] ?? TEXTES.en;
  useEffect(() => {
    document.documentElement.lang = montree;
  }, [montree]);

  // Langues affichées : la langue proposée prend le focus, puis la fenêtre prend la
  // hauteur de son contenu
  useLayoutEffect(() => {
    if (!infos) return;
    const zone = options.current;
    const proposee = zone?.querySelector<HTMLButtonElement>('.proposee') ?? zone?.querySelector('button');
    proposee?.focus();
    const image = requestAnimationFrame(() => {
      if (page.current) void api.taille(Math.ceil(page.current.getBoundingClientRect().height));
    });
    return () => cancelAnimationFrame(image);
  }, [infos, api]);

  // Flèches : d'une langue à l'autre
  function clavier(e: KeyboardEvent<HTMLDivElement>) {
    const pas = FLECHES[e.key];
    if (!pas || !options.current) return;
    const liste = [...options.current.querySelectorAll<HTMLButtonElement>('button')];
    const i = liste.indexOf(document.activeElement as HTMLButtonElement);
    liste[(i + pas + liste.length) % liste.length]?.focus();
    e.preventDefault();
  }

  return (
    <main className="langue" ref={page}>
      <div className="tete">
        <span className="pastille" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            width="26"
            height="26"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
          </svg>
        </span>
        <div>
          <h1 id="titre">{textes.titre}</h1>
          <p className="discret" id="sous-titre">
            Universal Learn Academy
          </p>
        </div>
      </div>
      <div className="options" id="options" role="group" aria-labelledby="titre" ref={options} onKeyDown={clavier}>
        {infos?.langues.map((l) => {
          const x = TEXTES[l.code] ?? TEXTES.en;
          const proposee = l.code === infos.proposee;
          return (
            <button
              key={l.code}
              type="button"
              className={'option' + (proposee ? ' proposee' : '')}
              lang={l.code}
              onClick={() => void api.choisir(l.code)}
              onMouseEnter={() => setMontree(l.code)}
              onFocus={() => setMontree(l.code)}
            >
              <strong>{l.nom}</strong>
              <span>{x.detail}</span>
              {proposee && <span className="systeme">{x.systeme}</span>}
            </button>
          );
        })}
      </div>
      <p className="aide" id="aide">
        {infos ? textes.aide : ''}
      </p>
    </main>
  );
}
