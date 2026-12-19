// Raccourcis de l'application : Bureau, menu Démarrer (ou des applications), dossiers choisis ;
// état de chacun et actions (créer, réparer, remplacer, afficher, supprimer, oublier).

import { useCallback, useEffect, useRef, useState } from 'react';

import type { EmplacementRaccourci, OperationRaccourci, StatutRaccourcis } from '../../../shared/api';
import { confirmer } from '../../commun/dialogues';
import { Bouton, Etat, type GenreEtat } from '../../commun/elements';
import { Icone } from '../../commun/Icone';
import { libelleLieu } from '../../commun/libelles';
import { note } from '../../commun/notes';
import { messageErreur, t } from '../../commun/textes';
import { Aide, api, Carte, useParametres } from '../contexte';

export function decrireRaccourci(l: EmplacementRaccourci): [GenreEtat, string] {
  const nom = t('commun.guillemets', { texte: l.name || l.fichier });
  const cible = l.currentTarget ? ` (${l.currentTarget})` : '';
  switch (l.status) {
    case 'ok':
      return ['ok', t('p.racc.ok', { nom })];
    case 'other-name':
      return ['ok', t('p.racc.autreNom', { nom })];
    case 'outdated':
      return ['alerte', t('p.racc.ancien', { nom, cible })];
    case 'broken':
      return ['alerte', t('p.racc.casse', { nom, cible })];
    case 'foreign':
      return ['alerte', l.currentTarget ? t('p.racc.etranger', { nom, cible }) : t('p.racc.illisible', { nom })];
    default:
      return ['', l.dirExiste === false ? t('p.racc.dossierAbsent') : t('p.racc.aucun')];
  }
}

function resultatRaccourci(r: OperationRaccourci, libelle: string): string {
  switch (r.outcome) {
    case 'created':
      return t('p.racc.cree', { libelle });
    case 'repaired':
      return t('p.racc.repare', { libelle });
    case 'replaced':
      return t('p.racc.remplace', { libelle });
    case 'already':
      return t('p.racc.deja', { libelle, nom: r.location.name });
    case 'removed':
      return t('p.racc.supprime', { libelle });
    case 'missing':
      return t('p.racc.manquant', { libelle });
    default:
      return t('p.racc.impossible', { libelle });
  }
}

type Liste = { statut: StatutRaccourcis } | { erreur: string } | null;

export function CarteRaccourcis() {
  const { info } = useParametres();
  const [liste, setListe] = useState<Liste>(null);
  const occupe = useRef(false);

  const actualiser = useCallback(async () => {
    try {
      setListe({ statut: await api.raccourcis.statut() });
    } catch (e) {
      setListe({ erreur: t('p.racc.lecture', { message: messageErreur(e) }) });
    }
  }, []);

  useEffect(() => {
    void actualiser();
    const auRetour = () => {
      if (!occupe.current) void actualiser();
    };
    window.addEventListener('focus', auRetour);
    return () => window.removeEventListener('focus', auRetour);
  }, [actualiser]);

  async function executer(l: EmplacementRaccourci, genre: 'creer' | 'supprimer') {
    if (occupe.current) return;
    occupe.current = true;
    const libelle = libelleLieu(l, info);
    try {
      let r: OperationRaccourci;
      if (genre === 'supprimer') {
        if (
          !(await confirmer({
            titre: t('p.racc.supprimerTitre'),
            message: t('p.racc.supprimerTexte', { nom: l.name, libelle }),
            valider: t('commun.supprimer'),
            danger: true,
          }))
        )
          return;
        r = await api.raccourcis.supprimer(l.id);
      } else {
        r = await api.raccourcis.creer(l.id);
        if (r.outcome === 'conflict') {
          if (
            !(await confirmer({
              titre: t('p.racc.remplacerTitre'),
              message: `${decrireRaccourci(r.location)[1]} ${t('p.racc.remplacerTexte')}`,
              valider: t('p.racc.remplacer'),
              danger: true,
            }))
          ) {
            note(t('p.racc.conserve'));
            return;
          }
          r = await api.raccourcis.creer(l.id, { confirmReplace: true });
        }
      }
      note(resultatRaccourci(r, libelle), { duree: 5000 });
    } catch (e) {
      note(t('p.racc.erreur', { message: messageErreur(e) }), { erreur: true, duree: 6000 });
    } finally {
      occupe.current = false;
      void actualiser();
    }
  }

  function ligne(l: EmplacementRaccourci) {
    const [genre, texte] = decrireRaccourci(l);
    return (
      <div key={l.id} className={`raccourci ${genre}`.trim()}>
        <Icone nom={l.id === 'bureau' ? 'ecran' : l.id === 'menu' ? 'menu' : 'dossier'} taille={18} />
        <div className="texte">
          <strong>{libelleLieu(l, info)}</strong>
          <span>{texte}</span>
          {l.others && l.others.length ? (
            <span className="aide">
              {t('p.racc.autres', { liste: l.others.map((n) => t('commun.guillemets', { texte: n })).join(', ') })}
            </span>
          ) : null}
          <span className="chemin" title={l.dir}>
            {l.dir}
          </span>
        </div>
        <div className="ligne">
          {l.action === 'create' ? (
            <Bouton genre="principal" onClick={() => void executer(l, 'creer')}>
              {t('p.racc.creer')}
            </Bouton>
          ) : null}
          {l.action === 'repair' ? (
            <Bouton genre="principal" onClick={() => void executer(l, 'creer')}>
              {t('p.racc.reparer')}
            </Bouton>
          ) : null}
          {l.action === 'replace' ? (
            <Bouton onClick={() => void executer(l, 'creer')}>{t('p.racc.remplacer') + '…'}</Bouton>
          ) : null}
          {l.file || l.dirExiste ? (
            <Bouton genre="leger" titre={t('p.racc.afficherTitre')} onClick={() => void api.raccourcis.afficher(l.id)}>
              {t('p.racc.afficher')}
            </Bouton>
          ) : null}
          {l.removable ? (
            <Bouton genre="discret-danger" onClick={() => void executer(l, 'supprimer')}>
              {t('commun.supprimer')}
            </Bouton>
          ) : null}
          {l.choisi ? (
            <Bouton
              genre="leger"
              titre={t('p.racc.oublierTitre')}
              onClick={async () => {
                await api.raccourcis.oublier(l.id);
                void actualiser();
              }}
            >
              {t('p.racc.oublier')}
            </Bouton>
          ) : null}
        </div>
      </div>
    );
  }

  let contenu;
  let pied = '';
  if (!liste) contenu = <Aide>{t('p.racc.recherche')}</Aide>;
  else if ('erreur' in liste) contenu = <Etat genre="erreur">{liste.erreur}</Etat>;
  else if (!liste.statut.supported) contenu = <Aide>{t('p.racc.nonPris')}</Aide>;
  else {
    const s = liste.statut;
    contenu = s.locations.map(ligne);
    pied = !s.packaged
      ? t('p.racc.piedDev')
      : s.plateforme === 'win32'
        ? t('p.racc.piedWindows')
        : s.appImage
          ? t('p.racc.piedAppImage')
          : '';
  }

  return (
    <Carte id="raccourcis" icone="raccourci" titre={t('p.racc.titre')} description={t('p.racc.description')}>
      <div className="raccourcis">{contenu}</div>
      <div className="ligne">
        <Bouton
          onClick={async () => {
            if (occupe.current) return;
            occupe.current = true;
            try {
              const r = await api.raccourcis.choisir();
              if (r.outcome !== 'canceled')
                note(resultatRaccourci(r, r.location ? r.location.label : t('p.racc.dossierChoisi')), {
                  duree: 5000,
                });
            } catch (e) {
              note(t('p.racc.erreur', { message: messageErreur(e) }), { erreur: true, duree: 6000 });
            } finally {
              occupe.current = false;
              void actualiser();
            }
          }}
        >
          {t('p.racc.autreDossier')}
        </Bouton>
        <Bouton genre="leger" onClick={() => void actualiser()}>
          {t('commun.actualiser')}
        </Bouton>
      </div>
      <Aide>{pied}</Aide>
    </Carte>
  );
}
