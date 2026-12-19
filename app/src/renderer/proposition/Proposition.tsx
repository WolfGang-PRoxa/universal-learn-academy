// Proposition de synchronisation automatique : texte selon le dépôt, réponse au
// processus principal (activer, plus tard, non), taille ajustée au contenu.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import type { ChoixProposition, InfosProposition } from '../../shared/api';

// Avant la réponse du processus principal : les textes français de la page d'origine
const ATTENTE: Record<string, string> = {
  titre: 'Synchroniser automatiquement les cours ?',
  sousTitre: 'Pour retrouver cours et progression d’un PC à l’autre.',
  depot:
    'Le dossier des données est un dépôt Git relié à {depot}. Universal Learn Academy peut le synchroniser sans intervention :',
  lancement: 'au lancement',
  intervalle: 'toutes les 30 minutes, même fenêtre fermée',
  reveil: 'au réveil du PC',
  fermeture: 'en quittant l’application',
  perimetreProgression: '',
  perimetreTout: '',
  aide: 'Modifiable à tout moment dans Paramètres › Synchronisation.',
  non: 'Non merci',
  plusTard: 'Plus tard',
  activer: 'Activer',
};

const MOMENTS = ['lancement', 'intervalle', 'reveil', 'fermeture'] as const;

export function Proposition() {
  const api = window.proposition;
  const [infos, setInfos] = useState<InfosProposition | null>(null);
  const page = useRef<HTMLElement>(null);
  const activer = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let actif = true;
    void api.infos().then((d) => {
      if (actif && d) setInfos(d);
    });
    return () => {
      actif = false;
    };
  }, [api]);

  // Textes dans la langue de l'interface (clés « s.proposition. » de src/shared/i18n)
  const x = infos ? infos.textes : ATTENTE;
  const texte = (cle: string): string => x[cle] ?? '';
  useEffect(() => {
    if (!infos) return;
    document.documentElement.lang = infos.langue;
    document.title = texte('titre');
  });

  const repondre = (choix: ChoixProposition) => void api.repondre(choix);
  useEffect(() => {
    const echap = (e: KeyboardEvent) => {
      if (e.key === 'Escape') void api.repondre('plus-tard');
    };
    document.addEventListener('keydown', echap);
    return () => document.removeEventListener('keydown', echap);
  }, [api]);

  // « Activer » a le focus (autofocus de la page d'origine), et la hauteur de la fenêtre
  // suit celle du contenu
  useLayoutEffect(() => {
    activer.current?.focus();
  }, []);
  useLayoutEffect(() => {
    if (!infos) return;
    const image = requestAnimationFrame(() => {
      if (page.current) void api.taille(Math.ceil(page.current.getBoundingClientRect().height));
    });
    return () => cancelAnimationFrame(image);
  }, [infos, api]);

  const [avant, apres] = texte('depot').split('{depot}');
  return (
    <main className="proposition" ref={page}>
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
            <path d="M17.5 19H7a5 5 0 1 1 1.1-9.9A6 6 0 0 1 19.6 11 4 4 0 0 1 17.5 19z" />
            <path d="M12 16v-5m-2.2 2.2L12 11l2.2 2.2" />
          </svg>
        </span>
        <div>
          <h1 id="titre">{texte('titre')}</h1>
          <p className="discret" id="sous-titre">
            {texte('sousTitre')}
          </p>
        </div>
      </div>
      <p id="intro">
        {avant}
        <code id="depot">{infos ? `${infos.adresse || infos.distant} (${infos.branche})` : '…'}</code>
        {apres ?? ''}
      </p>
      <ul className="moments">
        {MOMENTS.map((m) => (
          <li key={m} data-texte={m}>
            {texte(m)}
          </li>
        ))}
      </ul>
      <p className="perimetre" id="perimetre">
        {infos ? texte(infos.mode === 'progression' ? 'perimetreProgression' : 'perimetreTout') : ''}
      </p>
      <p className="aide" id="aide">
        {texte('aide')}
      </p>
      <div className="ligne actions">
        <button type="button" className="bouton leger" data-choix="non" onClick={() => repondre('non')}>
          {texte('non')}
        </button>
        <button type="button" className="bouton" data-choix="plus-tard" onClick={() => repondre('plus-tard')}>
          {texte('plusTard')}
        </button>
        <button
          type="button"
          className="bouton principal"
          data-choix="activer"
          ref={activer}
          onClick={() => repondre('activer')}
        >
          {texte('activer')}
        </button>
      </div>
    </main>
  );
}
