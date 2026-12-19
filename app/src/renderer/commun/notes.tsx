// Notes passagères en bas des fenêtres de l'hôte (« Profil créé », erreurs…), même balisage
// que note() des anciennes vues : <div class="note [erreur] [visible]"> dans #notes.

import { useSyncExternalStore } from 'react';

interface Note {
  id: number;
  message: string;
  erreur: boolean;
  visible: boolean;
}

let notes: Note[] = [];
let suivante = 1;
const abonnes = new Set<() => void>();

function changer(liste: Note[]): void {
  notes = liste;
  for (const f of abonnes) f();
}

function basculer(id: number, visible: boolean): void {
  changer(notes.map((n) => (n.id === id ? { ...n, visible } : n)));
}

/** Montre un message quelques secondes. */
export function note(message: string, { erreur = false, duree = 3500 }: { erreur?: boolean; duree?: number } = {}) {
  const id = suivante++;
  changer([...notes, { id, message, erreur, visible: false }]);
  // Une image plus tard pour que la transition d'apparition joue
  requestAnimationFrame(() => requestAnimationFrame(() => basculer(id, true)));
  setTimeout(() => {
    basculer(id, false);
    setTimeout(() => changer(notes.filter((n) => n.id !== id)), 300);
  }, duree);
}

const abonner = (f: () => void) => {
  abonnes.add(f);
  return () => abonnes.delete(f);
};

export function Notes() {
  const liste = useSyncExternalStore(abonner, () => notes);
  return (
    <div id="notes" className="notes" role="status" aria-live="polite">
      {liste.map((n) => (
        <div key={n.id} className={`note${n.erreur ? ' erreur' : ''}${n.visible ? ' visible' : ''}`}>
          {n.message}
        </div>
      ))}
    </div>
  );
}
