// Point d'entrée commun des fenêtres (2.15.0) : monte le composant de la page dans
// <div id="racine">, en mode strict de React.

import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

export function monter(page: ReactNode): void {
  const racine = document.getElementById('racine');
  if (!racine) throw new Error('#racine introuvable');
  createRoot(racine).render(<StrictMode>{page}</StrictMode>);
}
