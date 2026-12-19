// Dialogues modaux des fenêtres de l'hôte (confirmation, nouveautés), même balisage que les
// anciennes vues : <dialog> ouvert par showModal(), Échap = annuler.

import { useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';

import { Bouton } from './elements';
import { t } from './textes';

interface Dialogue {
  id: number;
  classe?: string;
  contenu: (fermer: () => void) => ReactNode;
  /** Échap ou fermeture sans réponse. */
  annuler: () => void;
}

let dialogues: Dialogue[] = [];
let suivant = 1;
const abonnes = new Set<() => void>();
const changer = (liste: Dialogue[]) => {
  dialogues = liste;
  for (const f of abonnes) f();
};
const retirer = (id: number) => changer(dialogues.filter((d) => d.id !== id));

/** Ouvre un dialogue ; `contenu` reçoit de quoi le refermer. */
export function ouvrirDialogue(
  contenu: (fermer: () => void) => ReactNode,
  { classe, surAnnulation }: { classe?: string; surAnnulation?: () => void } = {},
): void {
  const id = suivant++;
  changer([
    ...dialogues,
    {
      id,
      classe,
      contenu: (fermer) => contenu(fermer),
      annuler: () => {
        retirer(id);
        surAnnulation?.();
      },
    },
  ]);
}

/** Demande une confirmation : vrai si l'utilisateur valide. */
export function confirmer({
  titre,
  message,
  valider = t('commun.confirmer'),
  danger = false,
}: {
  titre: string;
  message?: string;
  valider?: string;
  danger?: boolean;
}): Promise<boolean> {
  return new Promise((resolve) => {
    let fini = false;
    const repondre = (v: boolean) => {
      if (fini) return;
      fini = true;
      resolve(v);
    };
    ouvrirDialogue(
      (fermer) => (
        <>
          <h2>{titre}</h2>
          {message ? <p>{message}</p> : null}
          <div className="ligne">
            <Bouton
              onClick={() => {
                fermer();
                repondre(false);
              }}
            >
              {t('commun.annuler')}
            </Bouton>
            <Bouton
              genre={danger ? 'discret-danger' : 'principal'}
              onClick={() => {
                fermer();
                repondre(true);
              }}
            >
              {valider}
            </Bouton>
          </div>
        </>
      ),
      { surAnnulation: () => repondre(false) },
    );
  });
}

function Modal({ d }: { d: Dialogue }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className={d.classe}
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        d.annuler();
      }}
    >
      {d.contenu(() => retirer(d.id))}
    </dialog>
  );
}

const abonner = (f: () => void) => {
  abonnes.add(f);
  return () => abonnes.delete(f);
};

export function Dialogues() {
  const liste = useSyncExternalStore(abonner, () => dialogues);
  return (
    <>
      {liste.map((d) => (
        <Modal key={d.id} d={d} />
      ))}
    </>
  );
}
