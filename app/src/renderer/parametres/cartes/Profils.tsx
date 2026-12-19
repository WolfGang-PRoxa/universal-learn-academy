// Profils (serveur local, extension ula) ; synchronisation du dossier des données ; soumissions
// reçues (administrateur du catalogue).

import { useCallback, useEffect, useRef, useState } from 'react';

import type { CursusExemple, EtatProfils, StatutAdmin, StatutSynchro } from '../../../shared/api';
import { Bouton, Etat, type GenreEtat } from '../../commun/elements';
import { messageCreation } from '../../commun/libelles';
import { note } from '../../commun/notes';
import { locale, messageErreur, t, tn } from '../../commun/textes';
import { Aide, api, Carte, cartesChangees, Interrupteur } from '../contexte';

/* -- Profil ---------------------------------------------------------------------------- */

export function CarteProfils() {
  const [e, setE] = useState<EtatProfils | { erreur: string } | null>(null);
  const [lecture, setLecture] = useState(0);
  const [cursus, setCursus] = useState<CursusExemple[]>([]);
  const nouveau = useRef<HTMLInputElement>(null);
  const choixCursus = useRef<HTMLSelectElement>(null);
  const telecharger = useRef<HTMLInputElement>(null);
  const renommer = useRef<HTMLInputElement>(null);

  const charger = useCallback(async () => {
    setE(null);
    try {
      setE(await api.profils.etat());
    } catch (err) {
      setE({ erreur: messageErreur(err) });
    }
    setLecture((n) => n + 1);
  }, []);
  useEffect(() => {
    void charger();
  }, [charger]);
  useEffect(() => {
    if (!e || 'erreur' in e) return;
    let actif = true;
    void api.profils.cursus().then((l) => actif && setCursus(l));
    return () => {
      actif = false;
    };
  }, [e]);

  let contenu;
  if (!e) contenu = <Aide>{t('commun.chargement')}</Aide>;
  else if ('erreur' in e)
    contenu = (
      <>
        <Etat genre="erreur">{e.erreur}</Etat>
        <div className="ligne">
          <Bouton genre="leger" onClick={() => void charger()}>
            {t('commun.reessayer')}
          </Bouton>
        </div>
      </>
    );
  else {
    const creer = async () => {
      try {
        const r = await api.profils.creer(
          nouveau.current?.value || e.session,
          choixCursus.current?.value || null,
          telecharger.current?.checked !== false,
        );
        note(messageCreation(r), { duree: 8000, erreur: Boolean(r.cursusExemple && r.cursusExemple.erreur) });
        void charger();
      } catch (err) {
        note(messageErreur(err), { erreur: true, duree: 6000 });
      }
    };
    contenu = (
      <>
        {e.profils.length ? (
          <div className="choix">
            {e.profils.map((p) => (
              <label key={p.nom}>
                <input
                  type="radio"
                  name="profil"
                  value={p.nom}
                  defaultChecked={p.nom === e.profil}
                  onChange={async () => {
                    try {
                      await api.profils.choisir(p.nom);
                      note(t('p.profil.noteChoisi', { nom: p.nom }));
                      void charger();
                    } catch (err) {
                      note(messageErreur(err), { erreur: true });
                    }
                  }}
                />
                <span>
                  <strong>{p.nom}</strong>
                  <span>{p.nom === e.profil ? t('p.profil.actif') : t('p.profil.cree', { date: p.cree || '—' })}</span>
                </span>
              </label>
            ))}
          </div>
        ) : (
          <Etat genre="alerte">{t('p.profil.aucun')}</Etat>
        )}
        <div className="champs">
          <label className="champ">
            <span>{t('p.profil.nouveau')}</span>
            <input
              ref={nouveau}
              className="saisie"
              type="text"
              defaultValue={e.profils.length ? '' : e.session}
              placeholder={e.session}
              spellCheck="false"
            />
          </label>
          <label className="champ">
            <span>{t('p.profil.cursusExemple')}</span>
            <select ref={choixCursus} className="saisie">
              <option value="">{t('p.profil.aucunCursus')}</option>
              {cursus.map((c) => (
                <option key={c.id} value={c.id}>
                  {t('p.profil.cursusOption', { titre: c.titre, n: c.nombre })}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="interrupteur">
          <input ref={telecharger} type="checkbox" defaultChecked />
          <span>{t('p.profil.telecharger')}</span>
        </label>
        <div className="ligne">
          <Bouton genre={e.profils.length ? '' : 'principal'} onClick={() => void creer()}>
            {t('p.profil.ajouter')}
          </Bouton>
        </div>
        {e.profil ? (
          <div className="champs avec-bouton">
            <label className="champ">
              <span>{t('p.profil.renommerLibelle', { nom: e.profil })}</span>
              <input ref={renommer} className="saisie" type="text" defaultValue={e.profil} spellCheck="false" />
            </label>
            <Bouton
              genre="leger"
              onClick={async () => {
                try {
                  await api.profils.renommer(e.profil ?? '', renommer.current?.value ?? '');
                  note(t('p.profil.noteRenomme'));
                  void charger();
                } catch (err) {
                  note(messageErreur(err), { erreur: true, duree: 6000 });
                }
              }}
            >
              {t('p.profil.renommer')}
            </Bouton>
          </div>
        ) : null}
        <Aide>{t('p.profil.aide')}</Aide>
      </>
    );
  }
  return (
    <Carte id="profil" icone="menu" titre={t('p.profil.titre')} description={t('p.profil.description')}>
      {/* Une clé par lecture : les champs repartent des valeurs lues */}
      <div className="pile" key={lecture}>
        {contenu}
      </div>
    </Carte>
  );
}

/* -- Synchronisation ------------------------------------------------------------------ */

export function decrireSynchro(s: StatutSynchro | null): [GenreEtat, string] {
  if (!s) return ['', t('commun.chargement')];
  if (s.enCours) return ['', t('p.synchro.enCours')];
  const d = s.dernier;
  if (!d) return ['', t(s.auto ? 'p.synchro.bientot' : 'p.synchro.jamais')];
  const quand = d.a
    ? new Date(d.a).toLocaleString(locale(), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
    : '';
  const bilan: string[] = [];
  if ('commits' in d && d.commits) bilan.push(t('p.synchro.bilanCommit'));
  if ('recus' in d && d.recus && d.recus.length) bilan.push(tn('p.synchro.bilanRecus', d.recus.length));
  if ('envoyes' in d && d.envoyes) bilan.push(tn('p.synchro.bilanEnvoyes', d.envoyes));
  switch (d.etat) {
    case 'synchronise':
      return ['ok', t('p.synchro.synchronise', { quand, bilan: bilan.join(', ') })];
    case 'a-jour':
      return ['ok', t('p.synchro.aJour', { quand })];
    case 'hors-ligne':
      return ['alerte', t('p.synchro.horsLigne', { message: d.message, quand })];
    case 'bloque':
      return ['alerte', `${d.message} (${quand})`];
    default:
      return ['erreur', `${d.message} (${quand})`];
  }
}

export function CarteSynchro() {
  const [s, setS] = useState<StatutSynchro | null>(null);
  useEffect(() => {
    void api.synchro.statut().then(setS);
    api.synchro.surStatut(setS);
  }, []);

  let zone = null;
  if (s && !s.visible)
    zone = (
      <>
        <Etat genre="">{s.raison || t('p.synchro.pasDepot')}</Etat>
        <Aide>{t(s.git ? 'p.synchro.commentFaire' : 'p.synchro.sansGit')}</Aide>
      </>
    );
  else if (s) {
    const [genre, texte] = decrireSynchro(s);
    const d = s.dernier;
    const conflits = d && 'conflits' in d && d.conflits && d.conflits.length ? d.conflits : null;
    const ignores = d && 'ignores' in d && d.ignores && d.ignores.length ? d.ignores : null;
    const avertissement = d && 'avertissement' in d ? d.avertissement : null;
    zone = (
      <>
        <p>
          {t('p.synchro.depot') + ' '}
          <code>{s.adresse || s.distant}</code>
          {' ' + t('p.synchro.branche', { branche: s.branche, distant: s.distant, git: s.git })}
        </p>
        <Etat genre={genre}>{texte}</Etat>
        {avertissement ? <Etat genre="alerte">{avertissement}</Etat> : null}
        {conflits ? (
          <ul className="aide">
            {conflits.map((c) => (
              <li key={c.chemin}>
                <code>{c.chemin}</code>
                {` : ${c.regle}`}
                {c.copie ? (
                  <span>
                    {` (${t('p.synchro.copie')} `}
                    <code>{c.copie.split('/').pop()}</code>)
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
        {ignores ? (
          <Etat genre="alerte">{tn('p.synchro.ignores', ignores.length, { liste: ignores.join(', ') })}</Etat>
        ) : null}
        <Aide>{t(s.mode === 'progression' ? 'p.synchro.perimetreProgression' : 'p.synchro.perimetreTout')}</Aide>
      </>
    );
  }

  return (
    <Carte id="synchro" icone="nuage" titre={t('p.synchro.titre')} description={t('p.synchro.description')}>
      <Interrupteur titre={t('p.synchro.auto')} aide={t('p.synchro.autoAide')}>
        <input
          type="checkbox"
          checked={Boolean(s && s.visible && s.auto === true)}
          disabled={Boolean(s && !s.visible)}
          onChange={async (e) => {
            const coche = e.currentTarget.checked;
            setS(await api.synchro.auto(coche));
            note(t(coche ? 'p.synchro.noteActive' : 'p.synchro.noteDesactive'));
          }}
        />
      </Interrupteur>
      <div className="ligne">
        <Bouton
          genre="principal"
          desactive={Boolean(s && (!s.visible || s.enCours))}
          onClick={() => void api.synchro.maintenant()}
        >
          {t('p.synchro.maintenant')}
        </Bouton>
        <Bouton genre="leger" onClick={() => void api.ouvrirDossier('donnees')}>
          {t('p.synchro.ouvrirDonnees')}
        </Bouton>
      </div>
      <div>{zone}</div>
      <Aide>{t('p.synchro.aide')}</Aide>
    </Carte>
  );
}

/* -- Soumissions reçues (administrateur du catalogue) ---------------------------------- */

// Carte toujours visible (2.11.0) : sans jeton, elle propose de l'enregistrer
function resumeVerification(d: StatutAdmin['derniere']): string {
  if (!d) return t('p.admin.jamaisVerifie');
  const heure = new Date(d.date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  if (d.erreur) return t('p.admin.verifErreur', { heure, erreur: d.erreur });
  if (!d.recues) return t('p.admin.verifAucune', { heure });
  return t('p.admin.verifRecues', { heure, n: d.recues, nouvelles: d.nouvelles });
}

export function CarteAdministration() {
  const [statut, setStatut] = useState<StatutAdmin | null>(null);
  const saisie = useRef<HTMLInputElement>(null);

  const actualiser = useCallback(async () => {
    try {
      setStatut(await api.admin.statut());
    } catch {
      setStatut({ configure: false } as StatutAdmin);
    }
  }, []);
  useEffect(() => {
    void actualiser();
  }, [actualiser]);
  useEffect(() => {
    if (statut) cartesChangees();
  }, [statut]);

  async function enregistrer(valeur: string) {
    try {
      const r = await api.admin.enregistrerJeton(valeur);
      note(t(r.supprime ? 'p.admin.retire' : 'p.admin.enregistre'));
      if (saisie.current) saisie.current.value = '';
      await actualiser();
    } catch (e) {
      note(messageErreur(e), { erreur: true, duree: 6000 });
    }
  }

  let zone = null;
  if (statut && statut.configure)
    zone = (
      <>
        <Etat genre="ok">{t('p.admin.actif', { service: statut.service })}</Etat>
        <label className="ligne">
          <span>{t('p.admin.intervalle')}</span>
          <select
            className="saisie"
            aria-label={t('p.admin.intervalle')}
            value={String(statut.intervalle)}
            onChange={async (e) => {
              try {
                setStatut(await api.admin.intervalle(Number(e.currentTarget.value)));
                note(t('p.admin.intervalleNote'));
              } catch (err) {
                note(messageErreur(err), { erreur: true });
              }
            }}
          >
            {(statut.intervalles || []).map((m) => (
              <option key={m} value={String(m)}>
                {t('p.admin.toutes.' + m)}
              </option>
            ))}
          </select>
        </label>
        <Aide>{resumeVerification(statut.derniere)}</Aide>
        <div className="ligne">
          <Bouton genre="principal" onClick={() => void api.admin.ouvrir()}>
            {t('p.admin.ouvrir')}
          </Bouton>
          <Bouton genre="leger" onClick={async () => setStatut(await api.admin.verifier())}>
            {t('p.admin.verifier')}
          </Bouton>
          <Bouton genre="leger" onClick={() => void enregistrer('')}>
            {t('p.admin.retirer')}
          </Bouton>
        </div>
      </>
    );
  else if (statut)
    zone = (
      <>
        <Aide>{t('p.admin.aide')}</Aide>
        <div className="ligne">
          <input
            ref={saisie}
            className="saisie"
            type="password"
            placeholder={t('p.admin.exemple')}
            autoComplete="off"
            spellCheck={false}
          />
          <Bouton genre="principal" onClick={() => void enregistrer(saisie.current?.value ?? '')}>
            {t('p.admin.enregistrer')}
          </Bouton>
        </div>
      </>
    );

  return (
    <Carte id="administration" icone="livre" titre={t('p.admin.titre')} description={t('p.admin.description')}>
      <div className="pile">{zone}</div>
    </Carte>
  );
}
