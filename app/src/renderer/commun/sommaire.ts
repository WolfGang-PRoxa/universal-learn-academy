// Sommaire repliable (documentation, paramètres) : la classe « sommaire-replie » sur <html>
// replie la colonne de gauche ; l'état est gardé dans le navigateur de la fenêtre, sous une clé.

import { useCallback, useEffect, useState } from 'react';

function lire(cle: string): boolean {
  try {
    return localStorage.getItem(cle) === '1';
  } catch {
    return false; // stockage indisponible
  }
}

/** [replié ?, basculer] ; la classe de <html> suit l'état. */
export function useSommaireRepliable(cle: string): [boolean, () => void] {
  const [replie, setReplie] = useState(() => lire(cle));
  useEffect(() => {
    document.documentElement.classList.toggle('sommaire-replie', replie);
  }, [replie]);
  const basculer = useCallback(() => {
    setReplie((avant) => {
      const apres = !avant;
      try {
        if (apres) localStorage.setItem(cle, '1');
        else localStorage.removeItem(cle);
      } catch {
        /* stockage indisponible */
      }
      return apres;
    });
  }, [cle]);
  return [replie, basculer];
}
