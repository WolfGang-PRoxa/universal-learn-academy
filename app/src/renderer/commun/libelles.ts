// Textes partagés par les paramètres et le paramétrage guidé.

import type { EmplacementRaccourci, InfoApp, ResultatCreationProfil } from '../../shared/api';
import { t } from './textes';

/** Libellé d'un emplacement de raccourci connu, dans la langue de l'interface. */
export function libelleLieu(l: EmplacementRaccourci, info: InfoApp | null): string {
  if (l.id === 'bureau') return t('p.racc.bureau');
  if (l.id === 'menu')
    return t(info && info.plateforme === 'win32' ? 'p.racc.menuDemarrer' : 'p.racc.menuApplications');
  return l.label;
}

/** Message après la création d'un profil (avec ou sans cursus exemple). */
export function messageCreation(r: ResultatCreationProfil | null): string {
  const x = r && r.cursusExemple;
  if (!x) return t('p.profil.noteCree');
  if (x.erreur !== undefined) return x.erreur;
  return t(x.telechargement ? 'p.profil.noteCreeCursusTelechargement' : 'p.profil.noteCreeCursus', {
    titre: x.titre,
    n: x.cours,
  });
}
