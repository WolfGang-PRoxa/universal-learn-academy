// Connexion aux assistants : Claude (Claude Code), ChatGPT (Codex CLI) et Gemini (Gemini CLI),
// par le compte de l'outil ou par une clé d'API chiffrée.

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

import type { FournisseurIa, ModeConnexion, ResultatCle, StatutClaude, StatutIa } from '../../../shared/api';
import { confirmer } from '../../commun/dialogues';
import { Bouton, Etat } from '../../commun/elements';
import { note } from '../../commun/notes';
import { messageErreur, t } from '../../commun/textes';
import { Aide, api, Carte, useParametres } from '../contexte';

type AutreIa = Exclude<FournisseurIa, 'claude'>;

/** Statut d'un assistant, relu à la demande ; pendant la lecture, la zone d'état patiente. */
function useStatut<S>(lire: () => Promise<S>) {
  const [statut, setStatut] = useState<S | null>(null);
  const [lecture, setLecture] = useState<'en-cours' | 'faite' | { erreur: string }>('en-cours');
  const actualiser = useCallback(async () => {
    setLecture('en-cours');
    try {
      setStatut(await lire());
      setLecture('faite');
    } catch (e) {
      setLecture({ erreur: messageErreur(e) });
    }
  }, [lire]);
  useEffect(() => {
    void actualiser();
  }, [actualiser]);
  return { statut, lecture, actualiser };
}

/** Choix compte / clé d'API. */
function ChoixMode({
  nom,
  mode,
  libelles,
  surChoix,
}: {
  nom: string;
  mode: ModeConnexion;
  libelles: Record<'compte' | 'cle', [string, string]>;
  surChoix: (m: ModeConnexion) => unknown;
}) {
  return (
    <div className="choix">
      {(['compte', 'cle'] as const).map((v) => (
        <label key={v}>
          <input type="radio" name={nom} value={v} defaultChecked={mode === v} onChange={() => void surChoix(v)} />
          <span>
            <strong>{libelles[v][0]}</strong>
            <span>{libelles[v][1]}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

/** Clé d'API : saisie, enregistrement, suppression et état de la clé enregistrée. */
function ZoneCle({
  s,
  libelle,
  aide,
  lienCle,
  placeholder,
  enregistrerCle,
  actualiser,
}: {
  s: { cleEnregistree: boolean; cleLisible: boolean; cleActive: boolean; chiffrementDisponible: boolean };
  libelle: string;
  aide: ReactNode;
  lienCle: () => void;
  placeholder: string;
  enregistrerCle: (v: string) => Promise<ResultatCle>;
  actualiser: () => unknown;
}) {
  const { proposerRedemarrage } = useParametres();
  const saisie = useRef<HTMLInputElement>(null);
  return (
    <>
      <label className="champ">
        <span>{libelle}</span>
        <input
          ref={saisie}
          className="saisie"
          type="password"
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      <p className="aide">
        {aide}{' '}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            lienCle();
          }}
        >
          {t('p.claude.creerCle')}
        </a>
        .
      </p>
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
              const r = await enregistrerCle(v);
              if (saisie.current) saisie.current.value = '';
              const avertissement = 'avertissement' in r ? r.avertissement : null;
              note(
                avertissement ? t('p.claude.cleEnregistreeAvert', { avertissement }) : t('p.claude.cleEnregistree'),
                { duree: 5000 },
              );
              proposerRedemarrage();
            } catch (e) {
              note(messageErreur(e), { erreur: true, duree: 6000 });
            }
            void actualiser();
          }}
        >
          {t('p.claude.enregistrerCle')}
        </Bouton>
        {s.cleEnregistree ? (
          <Bouton
            genre="discret-danger"
            onClick={async () => {
              if (
                !(await confirmer({
                  titre: t('p.claude.supprimerCleTitre'),
                  message: t('p.claude.supprimerCleTexte'),
                  valider: t('commun.supprimer'),
                  danger: true,
                }))
              )
                return;
              await enregistrerCle('');
              note(t('p.claude.cleSupprimee'));
              void actualiser();
            }}
          >
            {t('p.claude.supprimerCle')}
          </Bouton>
        ) : null}
      </div>
      {s.cleEnregistree && s.cleLisible ? (
        <Etat genre="ok">{t(s.cleActive ? 'p.claude.cleActive' : 'p.claude.cleApresRedemarrage')}</Etat>
      ) : s.cleEnregistree ? (
        <Etat genre="erreur">{t('p.claude.cleIllisible')}</Etat>
      ) : (
        <Etat genre="alerte">{t('p.claude.cleAucune')}</Etat>
      )}
      {s.chiffrementDisponible ? null : <Etat genre="erreur">{t('p.claude.sansChiffrement')}</Etat>}
    </>
  );
}

/** Version et chemin de l'outil : « Claude Code 2.x : /chemin ». */
const LigneOutil = ({ nom, outil }: { nom: string; outil: { version: string; executable: string } }) => (
  <p className="aide">
    {nom + ' '}
    <code>{outil.version}</code>
    {' : '}
    <code>{outil.executable}</code>
  </p>
);

/* -- Claude ------------------------------------------------------------------------- */

const lireClaude = () => api.claude.statut();

export function CarteClaude() {
  const { reglages, enregistrer, proposerRedemarrage } = useParametres();
  const [mode, setMode] = useState(reglages.claude.mode);
  const { statut: s, lecture, actualiser } = useStatut<StatutClaude>(lireClaude);

  let zoneEtat: ReactNode = null;
  if (lecture === 'en-cours') zoneEtat = <Etat genre="">{t('p.claude.verification')}</Etat>;
  else if (typeof lecture === 'object') zoneEtat = <Etat genre="erreur">{lecture.erreur}</Etat>;
  else if (s && !s.claudeCode)
    zoneEtat = (
      <>
        <Etat genre="alerte">{t('p.claude.absent')}</Etat>
        <div className="ligne">
          <Bouton genre="principal" onClick={() => void api.claude.lien('installation')}>
            {t('p.claude.installer')}
          </Bouton>
          <Bouton genre="leger" onClick={() => void actualiser()}>
            {t('p.claude.reverifier')}
          </Bouton>
        </div>
      </>
    );
  else if (s && s.claudeCode) {
    const c = s.compte || { connecte: false };
    let etatCompte: ReactNode;
    if (c.connecte && c.methode === 'claude.ai')
      etatCompte = (
        <Etat genre="ok">
          {t(c.abonnement ? 'p.claude.connecteAbonnement' : 'p.claude.connecteCompte', {
            email: c.email || '',
            abonnement: c.abonnement,
          })}
        </Etat>
      );
    else if (c.connecte)
      etatCompte = (
        <Etat genre="ok">
          {t('p.claude.connecteAutre', {
            methode: c.methode || t('p.claude.methodeInconnue'),
            email: c.email ? ', ' + c.email : '',
          })}
        </Etat>
      );
    else etatCompte = <Etat genre="alerte">{t('p.claude.deconnecte')}</Etat>;
    zoneEtat = (
      <>
        <LigneOutil nom="Claude Code" outil={s.claudeCode} />
        {mode === 'compte' ? (
          <>
            {etatCompte}
            <div className="ligne">
              <Bouton
                genre={c.connecte ? '' : 'principal'}
                onClick={async () => {
                  try {
                    await api.claude.connecter();
                    note(t('p.claude.noteTerminal'), { duree: 8000 });
                  } catch (e) {
                    note(messageErreur(e), { erreur: true });
                  }
                }}
              >
                {t(c.connecte ? 'p.claude.changerCompte' : 'p.claude.seConnecter')}
              </Bouton>
              {c.connecte ? (
                <Bouton
                  genre="discret-danger"
                  onClick={async () => {
                    if (
                      !(await confirmer({
                        titre: t('p.claude.deconnecterTitre'),
                        message: t('p.claude.deconnecterTexte'),
                        valider: t('p.claude.deconnecter'),
                        danger: true,
                      }))
                    )
                      return;
                    try {
                      await api.claude.deconnecter();
                      note(t('p.claude.noteDeconnecte'));
                    } catch (e) {
                      note(messageErreur(e), { erreur: true });
                    }
                    void actualiser();
                  }}
                >
                  {t('p.claude.seDeconnecter')}
                </Bouton>
              ) : null}
              <Bouton genre="leger" onClick={() => void actualiser()}>
                {t('p.claude.verifier')}
              </Bouton>
            </div>
          </>
        ) : null}
      </>
    );
  }

  return (
    <Carte id="claude" icone="claude" titre={t('p.claude.titre')} description={t('p.claude.description')}>
      <ChoixMode
        nom="claude"
        mode={reglages.claude.mode}
        libelles={{
          compte: [t('p.claude.modeCompte'), t('p.claude.modeCompteAide')],
          cle: [t('p.claude.modeCle'), t('p.claude.modeCleAide')],
        }}
        surChoix={async (m) => {
          await enregistrer({ claude: { mode: m } });
          setMode(m);
          proposerRedemarrage();
        }}
      />
      <div className="choix-etat">{zoneEtat}</div>
      <div hidden={s ? mode !== 'cle' : undefined}>
        {s ? (
          <ZoneCle
            s={s}
            libelle={t('p.claude.cleLibelle')}
            aide={t('p.claude.cleAide')}
            lienCle={() => void api.claude.lien('cles')}
            placeholder="sk-ant-…"
            enregistrerCle={(v) => api.claude.enregistrerCle(v)}
            actualiser={actualiser}
          />
        ) : null}
      </div>
      <Aide>{t('p.claude.aide')}</Aide>
    </Carte>
  );
}

/* -- ChatGPT (Codex CLI) et Gemini (Gemini CLI), comme pour Claude ----------------------- */

export function CarteFournisseur({ f }: { f: AutreIa }) {
  const { reglages, enregistrer, proposerRedemarrage } = useParametres();
  const cle = (k: string, x?: Record<string, string>) => t(`p.ia.${f}.${k}`, x);
  const nom = t('p.assistant.nom.' + f);
  const outil = f === 'codex' ? 'Codex CLI' : 'Gemini CLI';
  const [mode, setMode] = useState<ModeConnexion>(reglages[f]?.mode || 'compte');
  const lire = useCallback(() => api.ia.statut(f), [f]);
  const { statut: s, lecture, actualiser } = useStatut<StatutIa>(lire);

  // Modèle et chemin de l'outil : réglages du serveur local des quiz
  const [outilLu, setOutilLu] = useState(false);
  const chemin = useRef<HTMLInputElement>(null);
  const modele = useRef<HTMLInputElement>(null);
  const [valeursOutil, setValeursOutil] = useState({ executable: '', modele: '' });
  useEffect(() => {
    api.quiz.etat().then(
      (e) => {
        const r = e.reglages[f] || { executable: '', modele: '' };
        setValeursOutil({ executable: r.executable || '', modele: r.modele || '' });
        setOutilLu(true);
      },
      () => setOutilLu(false),
    );
  }, [f]);
  useEffect(() => {
    if (chemin.current) chemin.current.value = valeursOutil.executable;
    if (modele.current) modele.current.value = valeursOutil.modele;
  }, [valeursOutil, outilLu]);

  function libelleCompte(c: NonNullable<StatutIa['compte']>): string {
    if (c.methode === 'cle') return t('p.ia.connecteCleOutil', { outil });
    if (c.methode === 'vertex') return t('p.ia.gemini.connecteVertex');
    if (c.email) return t('p.ia.connecteEmail', { outil, email: c.email });
    return t('p.ia.connecte', { outil });
  }

  let zoneEtat: ReactNode = null;
  if (lecture === 'en-cours') zoneEtat = <Etat genre="">{t('p.ia.verification', { outil })}</Etat>;
  else if (typeof lecture === 'object') zoneEtat = <Etat genre="erreur">{lecture.erreur}</Etat>;
  else if (s && s.serveur) zoneEtat = <Etat genre="erreur">{s.serveur}</Etat>;
  else if (s && !s.outil)
    zoneEtat = (
      <>
        <Etat genre="alerte">{cle('absent')}</Etat>
        <div className="ligne">
          <Bouton genre="principal" onClick={() => void api.ia.lien(f, 'installation')}>
            {t('p.ia.installer', { outil })}
          </Bouton>
          <Bouton genre="leger" onClick={() => void actualiser()}>
            {t('p.claude.reverifier')}
          </Bouton>
        </div>
      </>
    );
  else if (s && s.outil) {
    const c = s.compte || { connecte: false };
    zoneEtat = (
      <>
        <LigneOutil nom={outil} outil={s.outil} />
        {mode === 'compte' ? (
          <>
            {c.connecte ? (
              <Etat genre="ok">{libelleCompte(c)}</Etat>
            ) : (
              <Etat genre="alerte">{t('p.ia.deconnecte', { outil })}</Etat>
            )}
            <div className="ligne">
              <Bouton
                genre={c.connecte ? '' : 'principal'}
                onClick={async () => {
                  try {
                    await api.ia.connecter(f);
                    note(cle('noteTerminal'), { duree: 10000 });
                  } catch (e) {
                    note(messageErreur(e), { erreur: true });
                  }
                }}
              >
                {t(c.connecte ? 'p.claude.changerCompte' : 'p.claude.seConnecter')}
              </Bouton>
              {c.connecte && c.methode !== 'vertex' ? (
                <Bouton
                  genre="discret-danger"
                  onClick={async () => {
                    if (
                      !(await confirmer({
                        titre: t('p.ia.deconnecterTitre', { outil }),
                        message: cle('deconnecterTexte'),
                        valider: t('p.claude.deconnecter'),
                        danger: true,
                      }))
                    )
                      return;
                    try {
                      await api.ia.deconnecter(f);
                      note(t('p.ia.noteDeconnecte', { outil }));
                    } catch (e) {
                      note(messageErreur(e), { erreur: true });
                    }
                    void actualiser();
                  }}
                >
                  {t('p.claude.seDeconnecter')}
                </Bouton>
              ) : null}
              <Bouton genre="leger" onClick={() => void actualiser()}>
                {t('p.claude.verifier')}
              </Bouton>
            </div>
          </>
        ) : null}
      </>
    );
  }

  return (
    <Carte
      id={f === 'codex' ? 'chatgpt' : 'gemini'}
      icone="claude"
      titre={cle('titre')}
      description={cle('description')}
    >
      <ChoixMode
        nom={'mode-' + f}
        mode={reglages[f]?.mode || 'compte'}
        libelles={{
          compte: [cle('modeCompte'), cle('modeCompteAide')],
          cle: [cle('modeCle'), cle('modeCleAide')],
        }}
        surChoix={async (m) => {
          await enregistrer({ [f]: { mode: m } });
          setMode(m);
          proposerRedemarrage();
        }}
      />
      <div className="choix-etat">{zoneEtat}</div>
      <div hidden={s ? mode !== 'cle' : undefined}>
        {s ? (
          <ZoneCle
            s={s}
            libelle={cle('cleLibelle')}
            aide={cle('cleAide')}
            lienCle={() => void api.ia.lien(f, 'cles')}
            placeholder={f === 'codex' ? 'sk-…' : 'AIza…'}
            enregistrerCle={(v) => api.ia.enregistrerCle(f, v)}
            actualiser={actualiser}
          />
        ) : null}
      </div>
      <div className="pile">
        {outilLu ? (
          <>
            <label className="champ">
              <span>{t('p.ia.modele')}</span>
              <input
                ref={modele}
                className="saisie"
                type="text"
                placeholder={cle('modeleExemple')}
                spellCheck={false}
              />
            </label>
            <Aide>{cle('modeleAide')}</Aide>
            <label className="champ">
              <span>{t('p.ia.chemin', { outil })}</span>
              <input
                ref={chemin}
                className="saisie"
                type="text"
                placeholder={t('p.ia.cheminExemple')}
                spellCheck={false}
              />
            </label>
            <div className="ligne">
              <Bouton
                onClick={async () => {
                  try {
                    await api.quiz.reglages({
                      [f]: {
                        executable: (chemin.current?.value || '').trim(),
                        modele: (modele.current?.value || '').trim(),
                      },
                    });
                    note(t('p.ia.noteReglages', { nom }));
                    void actualiser();
                  } catch (err) {
                    note(messageErreur(err), { erreur: true });
                  }
                }}
              >
                {t('commun.enregistrer')}
              </Bouton>
            </div>
          </>
        ) : null}
      </div>
      <Aide>{cle('aide')}</Aide>
    </Carte>
  );
}
