// Paramétrage guidé (2.6.0, en React depuis 2.15.0) : les réglages de l'application présentés
// un par un, avec une courte explication et l'endroit où les retrouver ensuite dans les
// paramètres. Chaque choix s'applique tout de suite, par les mêmes canaux que la page des
// paramètres ; « Suivant » fait en plus l'action d'une étape qui en a une (création du profil).
// Les étapes sans objet sur ce poste sont sautées (pas de zone de notification, dossier des
// données qui n'est pas un dépôt Git…).
//
// L'étape courante est gardée dans l'adresse (#langue…) : changer de langue recharge la page
// et le guide reprend au même endroit.
//
// Depuis la version 2.14.2, le guide est posé par-dessus la page dans la fenêtre des cours
// (parametres-integres.ts), comme la documentation et les paramètres : la croix, Échap,
// « Quitter le guide » et un clic sur le voile le referment ; les choix déjà faits restent
// appliqués.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import type {
  CursusExemple,
  EtatProfils,
  InfoApp,
  ModificationReglages,
  ReglagesPublics,
  StatutClaude,
  StatutRaccourcis,
  StatutSynchro,
  TextesLangue,
} from '../../shared/api';
import { Bouton, Etat } from '../commun/elements';
import { Icone } from '../commun/Icone';
import type { NomIcone } from '../commun/icones';
import { libelleLieu, messageCreation } from '../commun/libelles';
import { note, Notes } from '../commun/notes';
import { messageErreur, t } from '../commun/textes';

const api = window.studies;

/** État des profils, ou l'erreur du serveur local qui le donne. */
export type Profils = EtatProfils | { erreur: string };

/** Profil à créer, gardé d'un rechargement à l'autre (changement de langue). */
interface Brouillon {
  nom?: string;
  cursus?: string;
  telecharger?: boolean;
  /** Message de la création, une fois le profil créé par le guide. */
  profilCree?: string;
}

/** Ce que partagent les étapes. */
interface Contexte {
  textes: TextesLangue;
  info: InfoApp;
  reglages: ReglagesPublics;
  enregistrer: (partiel: ModificationReglages) => Promise<ReglagesPublics>;
  recharger: () => Promise<void>;
  profils: Profils;
  rafraichirProfils: () => Promise<Profils>;
  synchro: StatutSynchro | null;
  setSynchro: (s: StatutSynchro) => void;
  brouillon: Brouillon;
  garderBrouillon: () => void;
  redemarrage: boolean;
  demanderRedemarrage: () => void;
}

interface Etape {
  id: string;
  icone: NomIcone;
  /** Carte des paramètres où retrouver le réglage : [section, clé de son nom]. */
  section?: [string, string];
  visible?: (c: Contexte) => boolean;
  Contenu: (props: { c: Contexte }) => ReactNode;
}

export async function lireProfils(): Promise<Profils> {
  try {
    return await api.profils.etat();
  } catch (e) {
    return { erreur: messageErreur(e) };
  }
}

const sansProfil = (p: Profils): boolean => !('erreur' in p) && !p.profils.length;

/* -- Petits éléments ------------------------------------------------------------- */

function Option({
  nom,
  valeur,
  coche,
  titre,
  description,
  surChoix,
}: {
  nom: string;
  valeur: string;
  coche: boolean;
  titre: string;
  description?: string | null;
  surChoix: () => unknown;
}) {
  return (
    <label>
      <input type="radio" name={nom} value={valeur} defaultChecked={coche} onChange={() => void surChoix()} />
      <span>
        <strong>{titre}</strong>
        {description ? <span>{description}</span> : null}
      </span>
    </label>
  );
}

// « Plus tard : Paramètres › Échelle » (lien vers la carte des paramètres)
function Ou({ section, cleNav }: { section: string; cleNav: string }) {
  return (
    <p className="ou">
      <Icone nom="info" taille={14} />
      <span>
        {t('g.ou') + ' '}
        <a onClick={() => void api.aide.parametres(section)}>{`${t('p.titre')} › ${t(cleNav)}`}</a>
      </span>
    </p>
  );
}

const Aide = ({ children }: { children: ReactNode }) => <p className="aide">{children}</p>;

// Mises à jour automatiques (2.14.1) : la recherche est le réglage principal ; le détail
// (fréquence, téléchargement, installation, nouveautés) se règle dans les paramètres
const majAuto = (r: ReglagesPublics): boolean => (r.updates || {}).autoCheck !== false;

/* -- Étapes ------------------------------------------------------------------------ */

function Bienvenue({ c }: { c: Contexte }) {
  return (
    <>
      <p>{t('g.bienvenue.texte')}</p>
      <ul className="bienvenue-liste">
        {ETAPES.filter((e) => e.id !== 'bienvenue' && e.id !== 'fin' && visible(e, c)).map((e) => (
          <li key={e.id}>{t(`g.${e.id}.titre`)}</li>
        ))}
      </ul>
      <Aide>{t('g.bienvenue.aide')}</Aide>
    </>
  );
}

function ChoixLangue({ c }: { c: Contexte }) {
  return (
    <div className="choix">
      {c.textes.langues.map((l) => (
        <Option
          key={l.code}
          nom="langue"
          valeur={l.code}
          coche={l.code === c.textes.langue}
          titre={l.nom}
          description={l.code === 'fr' ? 'Interface en français' : 'English interface'}
          surChoix={() => api.i18n.definir(l.code)}
        />
      ))}
    </div>
  );
}

function Profil({ c }: { c: Contexte }) {
  const e = c.profils;
  if ('erreur' in e)
    return (
      <>
        <Etat genre="erreur">{e.erreur}</Etat>
        <Aide>{t('g.profil.serveur')}</Aide>
      </>
    );
  if (!e.profils.length) {
    if (c.brouillon.nom === undefined) c.brouillon.nom = e.session || '';
    return (
      <>
        <label className="champ">
          <span>{t('g.profil.nom')}</span>
          <input
            className="saisie"
            type="text"
            defaultValue={c.brouillon.nom}
            placeholder={e.session}
            spellCheck="false"
            onInput={(ev) => {
              c.brouillon.nom = ev.currentTarget.value;
              c.garderBrouillon();
            }}
          />
        </label>
        <Aide>{t('g.profil.nomAide')}</Aide>
      </>
    );
  }
  return (
    <>
      <div className="choix">
        {e.profils.map((p) => (
          <Option
            key={p.nom}
            nom="profil"
            valeur={p.nom}
            coche={p.nom === e.profil}
            titre={p.nom}
            description={p.nom === e.profil ? t('g.profil.actif') : null}
            surChoix={async () => {
              try {
                await api.profils.choisir(p.nom);
                await c.rafraichirProfils();
                note(t('g.profil.noteChoisi', { nom: p.nom }));
              } catch (err) {
                note(messageErreur(err), { erreur: true });
              }
            }}
          />
        ))}
      </div>
      <Aide>{t('g.profil.existant')}</Aide>
    </>
  );
}

function Cursus({ c }: { c: Contexte }) {
  const b = c.brouillon;
  const [liste, setListe] = useState<CursusExemple[] | null>(null);
  useEffect(() => {
    if (b.profilCree) return;
    let actif = true;
    void api.profils
      .cursus()
      .catch(() => [])
      .then((l) => {
        if (!actif) return;
        if (b.cursus === undefined) b.cursus = l[0] ? l[0].id : '';
        if (b.telecharger === undefined) b.telecharger = true;
        setListe(l);
      });
    return () => {
      actif = false;
    };
  }, [b]);
  if (b.profilCree) return <Etat genre="ok">{b.profilCree}</Etat>;
  if (!liste) return null;
  const choisir = (id: string) => () => {
    b.cursus = id;
    c.garderBrouillon();
  };
  return (
    <>
      {liste.length ? null : <Etat genre="alerte">{t('g.cursus.horsLigne')}</Etat>}
      <div className="choix">
        {liste.map((x) => (
          <Option
            key={x.id}
            nom="cursus"
            valeur={x.id}
            coche={b.cursus === x.id}
            titre={x.titre}
            description={t('g.cursus.nombre', { n: x.nombre }) + (x.description ? ' · ' + x.description : '')}
            surChoix={choisir(x.id)}
          />
        ))}
        <Option
          nom="cursus"
          valeur=""
          coche={b.cursus === ''}
          titre={t('g.cursus.aucun')}
          description={t('g.cursus.aucunAide')}
          surChoix={choisir('')}
        />
      </div>
      <label className="interrupteur">
        <input
          type="checkbox"
          defaultChecked={b.telecharger}
          onChange={(ev) => {
            b.telecharger = ev.currentTarget.checked;
            c.garderBrouillon();
          }}
        />
        <span>
          <strong>{t('p.profil.telecharger')}</strong>
          <br />
          <span className="aide">{t('g.cursus.telechargerAide')}</span>
        </span>
      </label>
    </>
  );
}

// Création du profil en quittant l'étape du cursus vers l'avant
async function creerProfil(c: Contexte): Promise<void> {
  const b = c.brouillon;
  if (b.profilCree) return;
  const e = await c.rafraichirProfils();
  const session = 'erreur' in e ? '' : e.session;
  const r = await api.profils.creer((b.nom || '').trim() || session, b.cursus || null, b.telecharger !== false);
  b.profilCree = messageCreation(r);
  c.garderBrouillon();
  note(b.profilCree, { duree: 8000, erreur: Boolean(r.cursusExemple && r.cursusExemple.erreur) });
  await c.rafraichirProfils();
}

function ZoneClaude({ mode, c, version }: { mode: string; c: Contexte; version: number }) {
  const [s, setS] = useState<StatutClaude | { erreur: string } | null>(null);
  const [tour, setTour] = useState(0);
  const saisie = useRef<HTMLInputElement>(null);
  const peindre = useCallback(() => setTour((n) => n + 1), []);
  useEffect(() => {
    let actif = true;
    api.claude.statut().then(
      (r) => actif && setS(r),
      (e: unknown) => actif && setS({ erreur: messageErreur(e) }),
    );
    return () => {
      actif = false;
    };
  }, [tour, version]);

  let blocs: ReactNode;
  if (!s) blocs = <Etat genre="">{t('p.claude.verification')}</Etat>;
  else if ('erreur' in s) blocs = <Etat genre="erreur">{s.erreur}</Etat>;
  else if (!s.claudeCode)
    blocs = (
      <>
        <Etat genre="alerte">{t('g.claude.absent')}</Etat>
        <div className="ligne">
          <Bouton genre="principal" onClick={() => void api.claude.lien('installation')}>
            {t('p.claude.installer')}
          </Bouton>
          <Bouton genre="leger" onClick={peindre}>
            {t('p.claude.reverifier')}
          </Bouton>
        </div>
      </>
    );
  else if (mode === 'compte') {
    const compte = s.compte || { connecte: false };
    blocs = (
      <>
        {compte.connecte ? (
          <Etat genre="ok">
            {compte.email ? t('g.claude.connecte', { compte: compte.email }) : t('g.claude.connecteSimple')}
          </Etat>
        ) : (
          <Etat genre="alerte">{t('p.claude.deconnecte')}</Etat>
        )}
        <div className="ligne">
          {compte.connecte ? null : (
            <Bouton
              genre="principal"
              onClick={async () => {
                try {
                  await api.claude.connecter();
                  note(t('p.claude.noteTerminal'), { duree: 8000 });
                } catch (e) {
                  note(messageErreur(e), { erreur: true });
                }
              }}
            >
              {t('p.claude.seConnecter')}
            </Bouton>
          )}
          <Bouton genre="leger" onClick={peindre}>
            {t('p.claude.verifier')}
          </Bouton>
        </div>
      </>
    );
  } else
    blocs = (
      <>
        {s.cleEnregistree && s.cleLisible ? (
          <Etat genre="ok">{t('g.claude.cleOk')}</Etat>
        ) : (
          <Etat genre="alerte">{t('p.claude.cleAucune')}</Etat>
        )}
        <label className="champ">
          <span>{t('p.claude.cleLibelle')}</span>
          <input
            key={tour}
            ref={saisie}
            className="saisie"
            type="password"
            placeholder="sk-ant-…"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <div className="ligne">
          <Bouton
            genre="principal"
            desactive={!s.chiffrementDisponible}
            onClick={async () => {
              const v = (saisie.current?.value || '').trim();
              if (!v) {
                note(t('p.claude.collerCle'), { erreur: true });
                return;
              }
              try {
                await api.claude.enregistrerCle(v);
                note(t('p.claude.cleEnregistree'));
                c.demanderRedemarrage();
                peindre();
              } catch (e) {
                note(messageErreur(e), { erreur: true, duree: 6000 });
              }
            }}
          >
            {t('p.claude.enregistrerCle')}
          </Bouton>
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              void api.claude.lien('cles');
            }}
          >
            {t('p.claude.creerCle')}
          </a>
        </div>
      </>
    );
  return <div className="pile">{blocs}</div>;
}

function Claude({ c }: { c: Contexte }) {
  const mode = c.reglages.claude.mode;
  const [version, setVersion] = useState(0);
  const choisir = (m: 'compte' | 'cle') => async () => {
    await c.enregistrer({ claude: { mode: m } });
    c.demanderRedemarrage();
    setVersion((n) => n + 1);
  };
  return (
    <>
      <div className="choix">
        <Option
          nom="claude"
          valeur="compte"
          coche={mode === 'compte'}
          titre={t('p.claude.modeCompte')}
          description={t('p.claude.modeCompteAide')}
          surChoix={choisir('compte')}
        />
        <Option
          nom="claude"
          valeur="cle"
          coche={mode === 'cle'}
          titre={t('p.claude.modeCle')}
          description={t('p.claude.modeCleAide')}
          surChoix={choisir('cle')}
        />
      </div>
      <ZoneClaude mode={mode} c={c} version={version} />
      <Aide>{t('g.claude.facultatif')}</Aide>
    </>
  );
}

function Echelle({ c }: { c: Contexte }) {
  const actuelle = c.reglages.affichage?.echelle || 0;
  const pas: number[] = [];
  for (let p = 50; p <= 200; p += 10) pas.push(p);
  return (
    <>
      <label className="champ">
        <span>{t('p.echelle.libelle')}</span>
        <select
          className="saisie"
          defaultValue={String(actuelle)}
          style={{ maxWidth: '16rem' }}
          onChange={(e) => void c.enregistrer({ affichage: { echelle: Number(e.currentTarget.value) } })}
        >
          <option value="0">{t('p.echelle.auto')}</option>
          {pas.map((p) => (
            <option key={p} value={String(p)}>{`${p} %`}</option>
          ))}
        </select>
      </label>
      <Aide>{t('g.echelle.aide')}</Aide>
    </>
  );
}

function Fenetre({ c }: { c: Contexte }) {
  const mode = c.reglages.fenetre.mode;
  return (
    <div className="choix">
      <Option
        nom="fenetre"
        valeur="agrandie"
        coche={mode === 'agrandie'}
        titre={t('p.fenetre.agrandie')}
        description={t('g.fenetre.agrandieAide')}
        surChoix={() => c.enregistrer({ fenetre: { mode: 'agrandie' } })}
      />
      <Option
        nom="fenetre"
        valeur="personnalisee"
        coche={mode === 'personnalisee'}
        titre={t('g.fenetre.actuelle')}
        description={t('g.fenetre.actuelleAide')}
        surChoix={async () => {
          const b = await api.bornesActuelles();
          await c.enregistrer({ fenetre: b ? { mode: 'personnalisee', bornes: b } : { mode: 'personnalisee' } });
          note(t('p.fenetre.noteReprise'));
        }}
      />
    </div>
  );
}

function ArrierePlan({ c }: { c: Contexte }) {
  const actif = !c.reglages.arrierePlan || c.reglages.arrierePlan.fermeture !== false;
  return (
    <div className="choix">
      <Option
        nom="arriere"
        valeur="garder"
        coche={actif}
        titre={t('g.arriere.garder')}
        description={t('g.arriere.garderAide')}
        surChoix={() => c.enregistrer({ arrierePlan: { fermeture: true } })}
      />
      <Option
        nom="arriere"
        valeur="quitter"
        coche={!actif}
        titre={t('g.arriere.quitter')}
        description={t('g.arriere.quitterAide')}
        surChoix={() => c.enregistrer({ arrierePlan: { fermeture: false } })}
      />
    </div>
  );
}

function MisesAJour({ c }: { c: Contexte }) {
  const auto = majAuto(c.reglages);
  return (
    <>
      <div className="choix">
        <Option
          nom="maj"
          valeur="auto"
          coche={auto}
          titre={t('g.maj.auto')}
          description={t('g.maj.autoAide')}
          surChoix={() => c.enregistrer({ updates: { autoCheck: true, autoDownload: true, installOnQuit: true } })}
        />
        <Option
          nom="maj"
          valeur="manuel"
          coche={!auto}
          titre={t('g.maj.manuel')}
          description={t('g.maj.manuelAide')}
          surChoix={() => c.enregistrer({ updates: { autoCheck: false, autoDownload: false, installOnQuit: false } })}
        />
      </div>
      {c.info.installee ? null : <Aide>{t('g.maj.dev')}</Aide>}
    </>
  );
}

function Raccourcis({ c }: { c: Contexte }) {
  const [s, setS] = useState<StatutRaccourcis | { erreur: string } | null>(null);
  const [tour, setTour] = useState(0);
  useEffect(() => {
    let actif = true;
    api.raccourcis.statut().then(
      (r) => actif && setS(r),
      (e: unknown) => actif && setS({ erreur: messageErreur(e) }),
    );
    return () => {
      actif = false;
    };
  }, [tour]);

  let zone: ReactNode;
  if (!s) zone = <Aide>{t('p.racc.recherche')}</Aide>;
  else if ('erreur' in s) zone = <Etat genre="erreur">{s.erreur}</Etat>;
  else if (!s.supported) zone = <Aide>{t('p.racc.nonPris')}</Aide>;
  else
    zone = s.locations
      .filter((l) => !l.choisi)
      .map((l) => {
        const present = l.status === 'ok' || l.status === 'other-name';
        const action = l.action === 'create' || l.action === 'repair';
        return (
          <div key={l.id} className={'lieu' + (present ? ' ok' : '')}>
            <Icone nom={present ? 'ok' : l.id === 'bureau' ? 'ecran' : 'menu'} taille={18} />
            <div className="texte">
              <strong>{libelleLieu(l, c.info)}</strong>
              <span>
                {present
                  ? t('g.raccourcis.present')
                  : l.status === 'missing'
                    ? t('g.raccourcis.absent')
                    : t('g.raccourcis.aReparer')}
              </span>
            </div>
            {action ? (
              <Bouton
                genre="principal"
                onClick={async () => {
                  try {
                    await api.raccourcis.creer(l.id);
                    note(t('p.racc.cree', { libelle: libelleLieu(l, c.info) }));
                  } catch (e) {
                    note(t('p.racc.erreur', { message: messageErreur(e) }), { erreur: true });
                  }
                  setTour((n) => n + 1);
                }}
              >
                {t(l.action === 'repair' ? 'p.racc.reparer' : 'g.raccourcis.creer')}
              </Bouton>
            ) : null}
          </div>
        );
      });
  return (
    <>
      <div className="lieux">{zone}</div>
      <Aide>{t('g.raccourcis.aide')}</Aide>
    </>
  );
}

function Donnees({ c }: { c: Contexte }) {
  const [actuel, setActuel] = useState(c.info.racine || '—');
  return (
    <>
      <p>
        {t('p.donnees.actuel') + ' '}
        <code>{actuel}</code>
      </p>
      <div className="ligne">
        <Bouton
          onClick={async () => {
            const r = await api.donnees.choisir();
            if (!r.ok) return;
            setActuel(r.dossier);
            note(t(r.depot ? 'p.donnees.noteDepot' : 'p.donnees.noteChoisi'));
            c.demanderRedemarrage();
          }}
        >
          {t('p.donnees.choisir')}
        </Bouton>
        {c.info.racine !== c.info.dossierParDefaut ? (
          <Bouton
            genre="leger"
            onClick={async () => {
              const r = await api.donnees.defaut();
              if (r.ok) setActuel(r.dossier);
              c.demanderRedemarrage();
            }}
          >
            {t('p.donnees.defaut')}
          </Bouton>
        ) : null}
      </div>
      <Aide>{t('g.donnees.aide')}</Aide>
    </>
  );
}

function Synchro({ c }: { c: Contexte }) {
  const s = c.synchro;
  if (!s) return null;
  return (
    <>
      <p>
        {t('p.synchro.depot') + ' '}
        <code>{s.adresse || s.distant}</code>
      </p>
      <div className="choix">
        <Option
          nom="synchro"
          valeur="oui"
          coche={s.auto === true}
          titre={t('g.synchro.oui')}
          description={t('p.synchro.autoAide')}
          surChoix={async () => c.setSynchro(await api.synchro.auto(true))}
        />
        <Option
          nom="synchro"
          valeur="non"
          coche={s.auto !== true}
          titre={t('g.synchro.non')}
          description={t('g.synchro.nonAide')}
          surChoix={async () => c.setSynchro(await api.synchro.auto(false))}
        />
      </div>
    </>
  );
}

function Fin({ c }: { c: Contexte }) {
  const { recharger, rafraichirProfils } = c;
  useEffect(() => {
    void recharger();
    void rafraichirProfils();
  }, [recharger, rafraichirProfils]);
  const r = c.reglages;
  const e = c.profils;
  const echelle = r.affichage?.echelle || 0;
  const ligne = (cle: string, valeur: ReactNode) => (
    <li key={cle}>
      <span>{t(cle)}</span>
      <span>{valeur}</span>
    </li>
  );
  return (
    <>
      <ul className="recap">
        {ligne('p.nav.langue', c.textes.langues.find((l) => l.code === c.textes.langue)?.nom)}
        {ligne('p.nav.profil', ('erreur' in e ? null : e.profil) || '—')}
        {ligne('p.nav.claude', t(r.claude.mode === 'cle' ? 'p.claude.modeCle' : 'p.claude.modeCompte'))}
        {ligne('p.nav.echelle', echelle ? `${echelle} %` : t('p.echelle.auto'))}
        {ligne('p.nav.fenetre', t(r.fenetre.mode === 'personnalisee' ? 'g.fenetre.actuelle' : 'p.fenetre.agrandie'))}
        {c.info.zoneNotification
          ? ligne('p.nav.arriere', t(r.arrierePlan.fermeture !== false ? 'g.arriere.garder' : 'g.arriere.quitter'))
          : null}
        {ligne('p.nav.maj', t(majAuto(r) ? 'g.maj.auto' : 'g.maj.manuel'))}
        {ligne('p.nav.donnees', r.donnees?.dossier || c.info.dossierParDefaut)}
        {c.synchro && c.synchro.visible
          ? ligne('p.nav.synchro', t(c.synchro.auto === true ? 'g.synchro.oui' : 'g.synchro.non'))
          : null}
      </ul>
      {c.redemarrage ? <Etat genre="alerte">{t('p.redemarrage.texte')}</Etat> : null}
      <div className="ligne">
        {c.redemarrage ? (
          <Bouton genre="principal" onClick={() => void api.redemarrer()}>
            {t('p.redemarrage.maintenant')}
          </Bouton>
        ) : null}
        <Bouton onClick={() => void api.aide.parametres()}>{t('g.fin.parametres')}</Bouton>
        <Bouton genre="leger" onClick={() => void api.aide.documentation()}>
          {t('g.fin.documentation')}
        </Bouton>
      </div>
    </>
  );
}

const ETAPES: Etape[] = [
  { id: 'bienvenue', icone: 'guide', Contenu: Bienvenue },
  { id: 'langue', icone: 'langue', section: ['langue', 'p.nav.langue'], Contenu: ChoixLangue },
  { id: 'profil', icone: 'menu', section: ['profil', 'p.nav.profil'], Contenu: Profil },
  {
    // Seulement s'il n'y a pas encore de profil : le cursus exemple accompagne sa création.
    // L'étape reste dans la liste une fois le profil créé par le guide (compteur stable,
    // retour en arrière possible) et montre alors ce qui a été fait.
    id: 'cursus',
    icone: 'livre',
    section: ['profil', 'p.nav.profil'],
    visible: (c) => Boolean(c.brouillon.profilCree) || sansProfil(c.profils),
    Contenu: Cursus,
  },
  { id: 'claude', icone: 'claude', section: ['claude', 'p.nav.claude'], Contenu: Claude },
  { id: 'echelle', icone: 'echelle', section: ['affichage', 'p.nav.echelle'], Contenu: Echelle },
  { id: 'fenetre', icone: 'ecran', section: ['fenetre', 'p.nav.fenetre'], Contenu: Fenetre },
  {
    id: 'arriere',
    icone: 'arriere',
    section: ['arriere-plan', 'p.nav.arriere'],
    visible: (c) => c.info.zoneNotification,
    Contenu: ArrierePlan,
  },
  { id: 'maj', icone: 'maj', section: ['mises-a-jour', 'p.nav.maj'], Contenu: MisesAJour },
  { id: 'raccourcis', icone: 'raccourci', section: ['raccourcis', 'p.nav.raccourcis'], Contenu: Raccourcis },
  { id: 'donnees', icone: 'dossier', section: ['donnees', 'p.nav.donnees'], Contenu: Donnees },
  {
    id: 'synchro',
    icone: 'nuage',
    section: ['synchro', 'p.nav.synchro'],
    visible: (c) => Boolean(c.synchro && c.synchro.visible),
    Contenu: Synchro,
  },
  { id: 'fin', icone: 'ok', Contenu: Fin },
];

function visible(e: Etape, c: Contexte): boolean {
  return !e.visible || e.visible(c);
}

/* -- Fenêtre ------------------------------------------------------------------------- */

function lireSession<T>(cle: string, defaut: T): T {
  try {
    return (JSON.parse(sessionStorage.getItem(cle) || 'null') as T | null) ?? defaut;
  } catch {
    return defaut;
  }
}

export function Guide(props: {
  textes: TextesLangue;
  info: InfoApp;
  reglages: ReglagesPublics;
  profils: Profils;
  synchro: StatutSynchro | null;
}) {
  const { textes, info } = props;
  const [reglages, setReglages] = useState(props.reglages);
  const [profils, setProfils] = useState(props.profils);
  const [synchro, setSynchro] = useState(props.synchro);
  const [redemarrage, setRedemarrage] = useState(() => sessionStorage.getItem('guide:redemarrage') === '1');
  // État partagé entre étapes (profil à créer), modifié sur place et gardé dans la session
  const [brouillon] = useState<Brouillon>(() => lireSession('guide:brouillon', {}));
  const [fermeture, setFermeture] = useState(false);
  const [occupe, setOccupe] = useState(false);

  const enregistrer = useCallback(async (partiel: ModificationReglages) => {
    const r = await api.modifier(partiel);
    setReglages(r);
    return r;
  }, []);
  const recharger = useCallback(async () => setReglages(await api.reglages()), []);
  const rafraichirProfils = useCallback(async () => {
    const p = await lireProfils();
    setProfils(p);
    return p;
  }, []);
  const garderBrouillon = useCallback(
    () => sessionStorage.setItem('guide:brouillon', JSON.stringify(brouillon)),
    [brouillon],
  );
  const demanderRedemarrage = useCallback(() => {
    setRedemarrage(true);
    sessionStorage.setItem('guide:redemarrage', '1');
  }, []);

  const c: Contexte = {
    textes,
    info,
    reglages,
    enregistrer,
    recharger,
    profils,
    rafraichirProfils,
    synchro,
    setSynchro,
    brouillon,
    garderBrouillon,
    redemarrage,
    demanderRedemarrage,
  };
  // Dernier contexte, pour la navigation qui suit une étape asynchrone
  const dernier = useRef(c);
  useLayoutEffect(() => {
    dernier.current = c;
  });

  const [courante, setCourante] = useState<Etape>(
    () => ETAPES.filter((e) => visible(e, c)).find((e) => e.id === location.hash.slice(1)) || ETAPES[0],
  );

  const fermee = useRef(false);
  const fermer = useCallback(() => {
    if (fermee.current) return;
    fermee.current = true;
    setFermeture(true);
    const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => void api.aide.fermer(), reduit ? 0 : 130);
  }, []);
  useEffect(() => {
    document.body.classList.toggle('fermeture', fermeture);
  }, [fermeture]);

  const enCours = useRef(false);
  const avancer = useCallback(
    async (pas: number) => {
      if (enCours.current) return;
      enCours.current = true;
      setOccupe(true);
      try {
        if (pas > 0 && courante.id === 'cursus') await creerProfil(dernier.current);
        if (pas > 0 && courante.id === 'fin') {
          fermer();
          return;
        }
        // Étape visible suivante (ou précédente) dans l'ordre du guide : la liste des
        // étapes visibles peut avoir changé à la création du profil
        const ctx = dernier.current;
        const pos = ETAPES.indexOf(courante);
        const cible =
          pas > 0
            ? ETAPES.slice(pos + 1).find((e) => visible(e, ctx)) || courante
            : ETAPES.slice(0, pos)
                .reverse()
                .find((e) => visible(e, ctx)) || ETAPES[0];
        setCourante(cible);
      } catch (e) {
        note(messageErreur(e), { erreur: true, duree: 7000 });
      } finally {
        enCours.current = false;
        setOccupe(false);
      }
    },
    [courante, fermer],
  );

  // Échap referme ; Entrée hors d'un champ de saisie passe à l'étape suivante
  useEffect(() => {
    const clavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault();
        fermer();
      }
      const cible = e.target instanceof Element ? e.target : null;
      if (e.key === 'Enter' && !cible?.closest('input[type=text], input[type=password], textarea, button, a, select'))
        void avancer(1);
    };
    document.addEventListener('keydown', clavier);
    return () => document.removeEventListener('keydown', clavier);
  }, [avancer, fermer]);

  const zone = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    history.replaceState(null, '', '#' + courante.id);
    if (zone.current) {
      zone.current.scrollTop = 0;
      zone.current.focus({ preventScroll: true });
    }
  }, [courante]);

  const liste = ETAPES.filter((e) => visible(e, c));
  const i = liste.indexOf(courante);
  const total = liste.length;
  const compteur =
    courante.id === 'bienvenue'
      ? t('g.compteurDebut', { n: total - 2 })
      : courante.id === 'fin'
        ? t('g.compteurFin')
        : t('g.compteur', { i, n: total - 2 });
  const Contenu = courante.Contenu;

  return (
    <>
      <div className="voile" id="voile" onClick={fermer}></div>
      <div className="panneau" id="panneau" role="dialog" aria-modal="true" aria-label={t('g.bienvenue.titre')}>
        <header className="tete-guide">
          <div className="progression">
            <span id="compteur">{compteur}</span>
            <div className="barre-progression" aria-hidden="true">
              <i id="barre" style={{ width: `${Math.round((i / (total - 1)) * 100)}%` }}></i>
            </div>
          </div>
          <button
            type="button"
            className="bouton-fermer"
            id="fermer"
            aria-label={t('commun.fermer')}
            title={t('p.fermerAide')}
            onClick={fermer}
          >
            <Icone nom="x" taille={20} />
          </button>
        </header>
        <main className="etape" id="etape" tabIndex={-1} aria-live="polite" ref={zone}>
          <div className="etape-tete">
            <Icone nom={courante.icone} taille={24} />
            <div>
              <h1>{t(`g.${courante.id}.titre`)}</h1>
              <p>{t(`g.${courante.id}.explication`)}</p>
            </div>
          </div>
          <Contenu key={courante.id} c={c} />
          {courante.section ? <Ou section={courante.section[0]} cleNav={courante.section[1]} /> : null}
        </main>
        <footer className="pied-guide">
          <button type="button" className="bouton leger" id="quitter" hidden={courante.id === 'fin'} onClick={fermer}>
            {t('g.quitter')}
          </button>
          <span className="espace"></span>
          <button
            type="button"
            className="bouton"
            id="precedent"
            hidden={i === 0}
            disabled={occupe}
            onClick={() => void avancer(-1)}
          >
            {'← ' + t('commun.precedent')}
          </button>
          <button
            type="button"
            className="bouton principal"
            id="suivant"
            disabled={occupe}
            onClick={() => void avancer(1)}
          >
            {courante.id === 'bienvenue'
              ? t('g.commencer')
              : courante.id === 'fin'
                ? t('commun.terminer')
                : t('commun.suivant') + ' →'}
          </button>
        </footer>
        <Notes />
      </div>
    </>
  );
}
