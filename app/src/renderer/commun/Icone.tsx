// Icône des fenêtres de l'hôte (commun/icones.ts), même balisage que icone() des anciennes
// vues : <span class="icone"><svg …></span>.

import { ICONES, type NomIcone } from './icones';

export function Icone({ nom, taille = 18 }: { nom: NomIcone; taille?: number }) {
  return (
    <span className="icone" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        width={taille}
        height={taille}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: ICONES[nom] }}
      />
    </span>
  );
}
