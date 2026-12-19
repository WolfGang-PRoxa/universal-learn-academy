// Mises à jour (2.14.1) : recherche automatique et sa fréquence, téléchargement, installation
// en quittant, nouveautés ; état de la recherche en direct.

import { useEffect, useState, type ReactNode } from 'react';

import type { DerniereRecherche, Nouveautes, ReglagesMaj, StatutMaj } from '../../../shared/api';
import { ouvrirDialogue } from '../../commun/dialogues';
import { Bouton, Etat, type GenreEtat } from '../../commun/elements';
import { note } from '../../commun/notes';
import { locale, t, tn } from '../../commun/textes';
import { Aide, api, Carte, Interrupteur, useParametres } from '../contexte';

export function decrireMaj(s: Partial<StatutMaj> | null | undefined): [GenreEtat, string] {
  switch (s && s.etat) {
    case 'recherche':
      return ['', t('p.maj.recherche')];
    case 'disponible':
      return ['', t('p.maj.disponible', { version: s?.version })];
    case 'telechargement':
      return ['', t('p.maj.telechargement', { pourcent: s?.pourcent ?? 0 })];
    case 'pret':
      return ['ok', t('p.maj.pret', { version: s?.version })];
    case 'a-jour':
      return ['ok', t(s?.viaGh ? 'p.maj.aJourGh' : 'p.maj.aJour')];
    case 'indisponible':
      return ['', s?.message ?? ''];
    case 'erreur':
      return ['erreur', t('p.maj.erreur', { message: s?.message })];
    default:
      return ['', t('p.maj.jamais')];
  }
}

// « 1 heure », « 30 minutes »
function duree(minutes: number): string {
  if (minutes >= 60) return tn('commun.heures', Math.round(minutes / 60));
  return tn('commun.minutes', Math.max(1, Math.round(minutes)));
}

// Texte d'une ligne du journal des modifications : `code` et **gras**, le reste tel quel ;
// un lien [texte](adresse) garde son texte
function ligneMarkdown(texte: string): ReactNode[] {
  const morceaux: ReactNode[] = [];
  const motif = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\([^)]*\)/g;
  let i = 0;
  let m: RegExpExecArray | null;
  while ((m = motif.exec(texte))) {
    if (m.index > i) morceaux.push(texte.slice(i, m.index));
    if (m[1] !== undefined) morceaux.push(<code key={m.index}>{m[1]}</code>);
    else if (m[2] !== undefined) morceaux.push(<strong key={m.index}>{m[2]}</strong>);
    else morceaux.push(m[3]);
    i = motif.lastIndex;
  }
  if (i < texte.length) morceaux.push(texte.slice(i));
  return morceaux;
}

type BlocNotes = { genre: 'h4' | 'p'; texte: ReactNode[] } | { genre: 'ul'; puces: ReactNode[][] };

// Section du journal (titres ###, listes « - », paragraphes) en éléments
function corpsMarkdown(texte: string, cle: string): ReactNode[] {
  const blocs: BlocNotes[] = [];
  let liste: { genre: 'ul'; puces: ReactNode[][] } | null = null;
  for (const brute of String(texte).split('\n')) {
    const ligne = brute.trim();
    if (!ligne) {
      liste = null;
      continue;
    }
    const titre = /^#{3,6}\s+(.*)$/.exec(ligne);
    const puce = /^[-*]\s+(.*)$/.exec(ligne);
    if (titre) {
      liste = null;
      blocs.push({ genre: 'h4', texte: ligneMarkdown(titre[1] ?? '') });
    } else if (puce) {
      if (!liste) blocs.push((liste = { genre: 'ul', puces: [] }));
      liste.puces.push(ligneMarkdown(puce[1] ?? ''));
    } else if (liste && /^\s{2,}/.test(brute)) {
      liste.puces[liste.puces.length - 1]?.push(' ', ...ligneMarkdown(ligne));
    } else {
      liste = null;
      blocs.push({ genre: 'p', texte: ligneMarkdown(ligne) });
    }
  }
  return blocs.map((b, n) => {
    const i = `${cle}-${n}`;
    return b.genre === 'ul' ? (
      <ul key={i}>
        {b.puces.map((p, j) => (
          <li key={j}>{p}</li>
        ))}
      </ul>
    ) : b.genre === 'h4' ? (
      <h4 key={i}>{b.texte}</h4>
    ) : (
      <p key={i}>{b.texte}</p>
    );
  });
}

// Nouveautés (2.14.1) : après une mise à jour (une fois) ou sur demande
function afficherNouveautes(n: Nouveautes) {
  ouvrirDialogue(
    (fermer) => (
      <>
        <h2>
          {n.enAttente
            ? t('p.maj.nouveautesTitre', { version: n.to })
            : t('p.maj.nouveautesVersion', { version: n.to })}
        </h2>
        <div className="nouveautes-corps">
          {n.sections.map((x, i) => [
            n.sections.length > 1 ? <h3 key={`t${i}`}>{x.version + (x.date ? ` · ${x.date}` : '')}</h3> : null,
            ...corpsMarkdown(x.body, String(i)),
          ])}
        </div>
        <div className="ligne">
          <Bouton genre="principal" onClick={fermer}>
            {t('commun.fermer')}
          </Bouton>
        </div>
      </>
    ),
    { classe: 'nouveautes' },
  );
}

async function montrerNouveautes() {
  const n = await api.maj.nouveautes();
  if (!n || !n.sections.length) note(t('p.maj.aucuneNouveaute'));
  else afficherNouveautes(n);
}

const quand = (iso: string) =>
  new Date(iso).toLocaleString(locale(), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export function CarteMisesAJour() {
  const { info, reglages, enregistrer } = useParametres();
  const [u, setU] = useState<Partial<ReglagesMaj>>(() => ({ ...(reglages.updates || {}) }));
  const [statut, setStatut] = useState<StatutMaj | null>(null);
  const [derniere, setDerniere] = useState<DerniereRecherche | null>(u.lastCheck ?? null);

  useEffect(() => {
    const peindre = (s: StatutMaj) => {
      setStatut(s);
      if (s && ['a-jour', 'disponible', 'erreur', 'indisponible'].includes(s.etat))
        setDerniere({ at: s.a ?? '', state: s.etat, version: s.version, message: s.message });
    };
    void api.maj.statut().then(peindre);
    api.maj.surStatut(peindre);
    // Première ouverture après une mise à jour : ses nouveautés, une fois
    api.maj
      .nouveautes()
      .then((n) => {
        if (n && n.enAttente && n.sections.length) afficherNouveautes(n);
      })
      .catch(() => {});
  }, []);

  const [genre, texte] = decrireMaj(statut);
  let texteDerniere: string;
  if (!derniere || !derniere.at) texteDerniere = t('p.maj.derniereJamais');
  else {
    const [, resultat] = decrireMaj({
      etat: derniere.state as StatutMaj['etat'],
      version: derniere.version,
      message: derniere.message,
    });
    texteDerniere = t('p.maj.derniere', { date: quand(derniere.at), resultat });
  }

  // Une case par réglage, enregistrée tout de suite
  const caseReglage = (
    cle: 'autoCheck' | 'autoDownload' | 'installOnQuit' | 'showNotes',
    titre: string,
    aide: string,
    apres?: () => void,
  ) => (
    <Interrupteur titre={titre} aide={aide}>
      <input
        type="checkbox"
        defaultChecked={u[cle] !== false}
        onChange={async (e) => {
          const coche = e.currentTarget.checked;
          const r = await enregistrer({ updates: { [cle]: coche } });
          setU((avant) => ({ ...avant, ...(r.updates || {}) }));
          note(t(coche ? 'p.maj.noteActive' : 'p.maj.noteDesactive', { reglage: titre }));
          apres?.();
        }}
      />
    </Interrupteur>
  );

  const minutes = info.intervallesMaj || [30, 60, 180, 360, 720, 1440];
  return (
    <Carte
      id="mises-a-jour"
      icone="maj"
      titre={t('p.maj.titre')}
      description={t('p.maj.description', { version: info.version })}
    >
      {caseReglage('autoCheck', t('p.maj.auto'), t('p.maj.autoAide'))}
      <label className="champ">
        <span>{t('p.maj.frequence')}</span>
        <select
          className="saisie"
          id="frequence-maj"
          defaultValue={String(u.intervalMinutes || 60)}
          disabled={u.autoCheck === false}
          onChange={async (e) => {
            const r = await enregistrer({ updates: { intervalMinutes: Number(e.currentTarget.value) } });
            const n = r.updates?.intervalMinutes ?? 60;
            setU((avant) => ({ ...avant, ...(r.updates || {}) }));
            note(n === 60 ? t('p.maj.noteFrequenceHeure') : t('p.maj.noteFrequence', { duree: duree(n) }));
          }}
        >
          {minutes.map((m) => (
            <option key={m} value={String(m)}>
              {m === 60 ? t('p.maj.toutesLesHeures') : t('p.maj.toutesLes', { duree: duree(m) })}
            </option>
          ))}
        </select>
      </label>
      {caseReglage('autoDownload', t('p.maj.autoTelecharger'), t('p.maj.autoTelechargerAide'), () => {
        void api.maj.statut().then(setStatut);
      })}
      {caseReglage('installOnQuit', t('p.maj.installerFermeture'), t('p.maj.installerFermetureAide'))}
      {caseReglage('showNotes', t('p.maj.montrerNouveautes'), t('p.maj.montrerNouveautesAide'))}
      <div className="ligne">
        <Bouton onClick={() => void api.maj.verifier()}>{t('p.maj.rechercher')}</Bouton>
        {statut && statut.etat === 'disponible' && u.autoDownload === false ? (
          <Bouton genre="principal" onClick={() => void api.maj.telecharger()}>
            {t('p.maj.telecharger')}
          </Bouton>
        ) : null}
        {statut && statut.etat === 'pret' ? (
          <Bouton genre="principal" onClick={() => void api.maj.installer()}>
            {t('p.maj.installer')}
          </Bouton>
        ) : null}
        <Bouton genre="leger" onClick={() => void montrerNouveautes()}>
          {t('p.maj.voirNouveautes')}
        </Bouton>
        <Bouton genre="leger" onClick={() => void api.ouvrirReleases()}>
          {t('p.maj.versions')}
        </Bouton>
      </div>
      <div>{statut ? <Etat genre={genre}>{texte}</Etat> : null}</div>
      <Aide>{texteDerniere}</Aide>
      <Aide>{t('p.maj.aide')}</Aide>
    </Carte>
  );
}
