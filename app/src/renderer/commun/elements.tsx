// Petits éléments des fenêtres de l'hôte, même balisage que les fonctions bouton() et etat()
// des anciennes vues : les feuilles de style restent les mêmes.

import type { ReactNode } from 'react';

import { Icone } from './Icone';
import type { NomIcone } from './icones';

export function Bouton({
  genre = '',
  titre,
  desactive,
  onClick,
  children,
}: {
  genre?: string;
  titre?: string;
  desactive?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" className={`bouton ${genre}`.trim()} title={titre} disabled={desactive} onClick={onClick}>
      {children}
    </button>
  );
}

export type GenreEtat = 'ok' | 'alerte' | 'erreur' | '';

const ICONE_ETAT: Record<GenreEtat, NomIcone> = { ok: 'ok', alerte: 'attention', erreur: 'x', '': 'info' };

/** Bandeau d'état : genre « ok », « alerte », « erreur » ou neutre. */
export function Etat({ genre, children }: { genre: GenreEtat; children: ReactNode }) {
  return (
    <div className={`etat ${genre}`.trim()}>
      <Icone nom={ICONE_ETAT[genre]} taille={16} />
      <span>{children}</span>
    </div>
  );
}
