// Ce que partagent les cartes des paramètres : informations de l'application, paramètres
// enregistrés et de quoi les modifier, proposition de redémarrage.

import { createContext, useContext, type ReactNode } from 'react';

import type { InfoApp, ModificationReglages, ReglagesPublics, TextesLangue } from '../../shared/api';
import { Icone } from '../commun/Icone';
import type { NomIcone } from '../commun/icones';

export const api = window.studies;

export interface ContexteParametres {
  textes: TextesLangue;
  info: InfoApp;
  reglages: ReglagesPublics;
  enregistrer: (partiel: ModificationReglages) => Promise<ReglagesPublics>;
  /** Bandeau « Redémarrer maintenant » en tête de page. */
  proposerRedemarrage: () => void;
  /** Montre ou cache le lien d'une section dans le sommaire (carte affichée après coup). */
  lienVisible: (id: string, visible: boolean) => void;
}

export const Contexte = createContext<ContexteParametres | null>(null);

export function useParametres(): ContexteParametres {
  const c = useContext(Contexte);
  if (!c) throw new Error('Contexte des paramètres absent');
  return c;
}

/** Carte affichée ou masquée après coup : la grille se range de nouveau. */
export const cartesChangees = () => document.dispatchEvent(new Event('cartes:changement'));

export function Carte({
  id,
  icone,
  titre,
  description,
  large = false,
  hidden,
  children,
}: {
  id: string;
  icone: NomIcone;
  titre: string;
  description?: string | null;
  large?: boolean;
  hidden?: boolean;
  children?: ReactNode;
}) {
  return (
    <section className={large ? 'carte large' : 'carte'} id={id} hidden={hidden}>
      <div className="carte-tete">
        <Icone nom={icone} taille={19} />
        <div>
          <h2>{titre}</h2>
          {description ? <p>{description}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

/** Case à cocher avec titre et aide, enregistrée par l'appelant. */
export function Interrupteur({
  titre,
  aide,
  children,
}: {
  titre: string;
  aide?: string;
  /** La case (<input type="checkbox">). */
  children: ReactNode;
}) {
  return (
    <label className="interrupteur">
      {children}
      <span>
        <strong>{titre}</strong>
        {aide !== undefined ? (
          <>
            <br />
            <span className="aide">{aide}</span>
          </>
        ) : null}
      </span>
    </label>
  );
}

export const Aide = ({ children }: { children: ReactNode }) => <p className="aide">{children}</p>;
