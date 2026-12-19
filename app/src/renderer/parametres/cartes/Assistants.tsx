// Réglages des quiz (serveur local) : assistant utilisé, IA préférées (ordre d'essai), modèles
// de Claude par usage et exécution du code.

import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';

import type { EtatQuiz, FournisseurIa, ReglagesQuiz } from '../../../shared/api';
import { Bouton, Etat } from '../../commun/elements';
import { note } from '../../commun/notes';
import { messageErreur, t } from '../../commun/textes';
import { Aide, api, Carte, cartesChangees, useParametres } from '../contexte';

const ASSISTANTS: FournisseurIa[] = ['claude', 'codex', 'gemini'];
const nomIa = (f: string) => t('p.assistant.nom.' + f);

/* -- Assistant utilisé par les quiz : Claude, ChatGPT (Codex CLI) ou Gemini ------------ */

export function CarteAssistant() {
  const [etat, setEtat] = useState<EtatQuiz | { erreur: string } | null>(null);
  const charger = useCallback(async () => {
    try {
      setEtat(await api.quiz.etat());
    } catch (err) {
      setEtat({ erreur: messageErreur(err) });
    }
  }, []);
  useEffect(() => {
    void charger();
  }, [charger]);

  let contenu;
  if (!etat) contenu = <Etat genre="">{t('p.modeles.lecture')}</Etat>;
  else if ('erreur' in etat)
    contenu = (
      <>
        <Etat genre="erreur">{etat.erreur}</Etat>
        <div className="ligne">
          <Bouton genre="leger" onClick={() => void charger()}>
            {t('commun.reessayer')}
          </Bouton>
        </div>
      </>
    );
  else {
    const a = etat.assistant || { fournisseur: 'claude' as const, disponible: etat.claude.disponible };
    const choisi = a.fournisseur;
    const outil = ('outil' in a && a.outil) || 'Claude Code';
    contenu = (
      <>
        {/* Une clé par lecture : les cases reprennent le choix enregistré */}
        <div className="choix" key={choisi}>
          {ASSISTANTS.map((f) => (
            <label key={f}>
              <input
                type="radio"
                name="assistant"
                value={f}
                defaultChecked={choisi === f}
                onChange={async () => {
                  try {
                    await api.quiz.reglages({ fournisseur: f });
                    note(t('p.assistant.note', { nom: nomIa(f) }));
                  } catch (err) {
                    note(messageErreur(err), { erreur: true });
                  }
                  void charger();
                }}
              />
              <span>
                <strong>{nomIa(f)}</strong>
                <span>{t('p.assistant.aide.' + f)}</span>
              </span>
            </label>
          ))}
        </div>
        {a.disponible ? (
          <Etat genre="ok">{t('p.assistant.pret', { outil, version: ('version' in a && a.version) || '' })}</Etat>
        ) : (
          <Etat genre="alerte">{t('p.assistant.absent', { outil })}</Etat>
        )}
        <Aide>
          {t(choisi === 'claude' ? 'p.assistant.reglagesClaude' : 'p.assistant.reglagesAutre', { nom: nomIa(choisi) })}
        </Aide>
      </>
    );
  }
  return (
    <Carte id="assistant" icone="bulle" titre={t('p.assistant.titre')} description={t('p.assistant.description')}>
      <div className="pile">{contenu}</div>
    </Carte>
  );
}

/* -- IA préférées : ordre d'essai des IA connectées, avec bascule automatique ---------- */

// Visible seulement quand au moins deux IA sont connectées : avec une seule, il n'y a
// rien à ordonner. L'ordre se règle en faisant glisser les blocs, ou au clavier avec
// les boutons ↑ et ↓ de chaque bloc. Les IA non connectées gardent leur place à la
// fin de la liste enregistrée (elles reprennent leur rang si on les reconnecte).
export function CarteIaPreferees() {
  const { lienVisible } = useParametres();
  const [ordre, setOrdre] = useState<FournisseurIa[]>([]);
  const [connectees, setConnectees] = useState<FournisseurIa[]>([]);
  const [visible, setVisible] = useState(false);
  const liste = useRef<HTMLOListElement>(null);

  const charger = useCallback(async () => {
    try {
      const [e, r] = await Promise.all([api.quiz.etat(), api.quiz.ia()]);
      setOrdre(e.reglages?.ordre || ASSISTANTS.slice());
      const ok = r.ia.filter((x) => x.ok).map((x) => x.fournisseur);
      setConnectees(ok);
      setVisible(ok.length >= 2);
    } catch {
      setVisible(false);
    }
  }, []);
  useEffect(() => {
    void charger();
  }, [charger]);
  useEffect(() => {
    lienVisible('preferees', visible);
    cartesChangees();
  }, [visible, lienVisible]);

  // Les IA connectées, dans l'ordre enregistré
  const rangees = ordre.filter((f) => connectees.includes(f));

  async function enregistrer(nouvel: FournisseurIa[]) {
    const suite = nouvel.concat(ordre.filter((f) => !nouvel.includes(f)));
    setOrdre(suite);
    try {
      await api.quiz.reglages({ ordre: suite });
      note(t('p.preferees.note', { nom: nomIa(nouvel[0] ?? '') }));
    } catch (err) {
      note(messageErreur(err), { erreur: true });
      void charger();
    }
  }

  function deplacer(f: FournisseurIa, sens: number) {
    const l = rangees.slice();
    const i = l.indexOf(f);
    const j = i + sens;
    if (i < 0 || j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j] as FournisseurIa, l[i] as FournisseurIa];
    void enregistrer(l).then(() =>
      liste.current?.querySelector<HTMLElement>(`[data-ia="${f}"] .ia-${sens < 0 ? 'monter' : 'descendre'}`)?.focus(),
    );
  }

  // Glisser-déposer : classes posées sur l'élément pendant le geste
  const glisse = useRef<FournisseurIa | null>(null);
  const bloc = (f: FournisseurIa, i: number) => (
    <li
      key={f}
      className="ia-bloc"
      draggable="true"
      data-ia={f}
      onDragStart={(e) => {
        glisse.current = f;
        e.dataTransfer.effectAllowed = 'move';
        e.currentTarget.classList.add('glisse');
      }}
      onDragEnd={(e) => {
        glisse.current = null;
        e.currentTarget.classList.remove('glisse');
        for (const x of liste.current?.children ?? []) x.classList.remove('cible');
      }}
      onDragOver={(e: DragEvent<HTMLLIElement>) => {
        if (!glisse.current || glisse.current === f) return;
        e.preventDefault();
        e.currentTarget.classList.add('cible');
      }}
      onDragLeave={(e) => e.currentTarget.classList.remove('cible')}
      onDrop={(e) => {
        e.preventDefault();
        const g = glisse.current;
        if (!g || g === f) return;
        const l = rangees.filter((x) => x !== g);
        l.splice(l.indexOf(f) + (rangees.indexOf(g) < rangees.indexOf(f) ? 1 : 0), 0, g);
        void enregistrer(l);
      }}
    >
      <span className="ia-rang" aria-hidden="true">
        {String(i + 1)}
      </span>
      <span className="ia-nom">
        <strong>{nomIa(f)}</strong>
        <span>{i === 0 ? t('p.preferees.principale') : t('p.preferees.relais', { n: i })}</span>
      </span>
      <span className="ia-actions">
        <Bouton
          genre="leger ia-monter"
          titre={t('p.preferees.monter', { nom: nomIa(f) })}
          desactive={i === 0}
          onClick={() => deplacer(f, -1)}
        >
          ↑
        </Bouton>
        <Bouton
          genre="leger ia-descendre"
          titre={t('p.preferees.descendre', { nom: nomIa(f) })}
          desactive={i === rangees.length - 1}
          onClick={() => deplacer(f, 1)}
        >
          ↓
        </Bouton>
      </span>
    </li>
  );

  return (
    <Carte
      id="preferees"
      icone="bulle"
      titre={t('p.preferees.titre')}
      description={t('p.preferees.description')}
      hidden={!visible}
    >
      <div className="pile">
        <ol className="ia-ordre" aria-label={t('p.preferees.titre')} ref={liste}>
          {rangees.map(bloc)}
        </ol>
        <Aide>{t('p.preferees.aide')}</Aide>
      </div>
    </Carte>
  );
}

/* -- Modèles de Claude et exécution du code (ex-« Réglages » des quiz) ------------------- */

// Libellés des usages connus dans la langue de l'interface (le serveur les donne en français)
function libelleUsage(id: string, usage: { libelle: string; description: string }) {
  const cle = `p.modeles.usage.${id}`;
  const titre = t(cle);
  return titre === cle
    ? { libelle: usage.libelle, description: usage.description }
    : { libelle: titre, description: t(cle + '.aide') };
}

function libelleModele(m: { id: string; libelle: string }): string {
  const cle = `p.modeles.modele.${m.id || 'defaut'}`;
  const texte = t(cle);
  return texte === cle ? m.libelle : texte;
}

const LANGAGES: Record<string, string> = {
  sql: 'SQL',
  javascript: 'JavaScript',
  python: 'Python',
  c: 'C',
  'c-posix': 'C POSIX (WSL)',
};

/** Un usage (aide, correction…) : modèle (ou modèle libre), effort, essai. */
function Usage({
  id,
  e,
  r,
  enregistrer,
}: {
  id: string;
  e: EtatQuiz;
  r: ReglagesQuiz;
  enregistrer: () => Promise<void>;
}) {
  const reglage = r.usages[id] ?? { modele: '', effort: '' };
  r.usages[id] = reglage;
  const { libelle, description } = libelleUsage(id, e.usages[id] ?? { libelle: id, description: '' });
  const connu = e.modeles.some((m) => m.id === reglage.modele);
  const [autre, setAutre] = useState(!connu);
  const libre = useRef<HTMLInputElement>(null);
  const [test, setTest] = useState<{ en: boolean; texte: string }>({ en: false, texte: '' });
  return (
    <div className="usage">
      <div>
        <strong>{libelle}</strong>
        <br />
        <span className="aide">{description}</span>
      </div>
      <div className="ligne">
        <select
          className="saisie"
          aria-label={t('p.modeles.modeleAria', { usage: libelle })}
          defaultValue={connu ? reglage.modele : '__autre'}
          onChange={(ev) => {
            const v = ev.currentTarget.value;
            setAutre(v === '__autre');
            reglage.modele = v === '__autre' ? (libre.current?.value || '').trim() : v;
          }}
        >
          {e.modeles.map((m) => (
            <option key={m.id} value={m.id}>
              {libelleModele(m)}
            </option>
          ))}
          <option value="__autre">{t('p.modeles.autre')}</option>
        </select>
        <input
          ref={libre}
          className="saisie"
          type="text"
          placeholder="claude-sonnet-5…"
          defaultValue={connu ? '' : reglage.modele}
          hidden={!autre}
          onInput={(ev) => {
            reglage.modele = ev.currentTarget.value.trim();
          }}
        />
        <select
          className="saisie"
          aria-label={t('p.modeles.effortAria', { usage: libelle })}
          defaultValue={reglage.effort}
          onChange={(ev) => {
            reglage.effort = ev.currentTarget.value;
          }}
        >
          {e.efforts.map((x) => (
            <option key={x} value={x}>
              {x ? t('p.modeles.effort', { x }) : t('p.modeles.effortDefaut')}
            </option>
          ))}
        </select>
        <Bouton
          genre="leger"
          desactive={test.en}
          onClick={async () => {
            setTest({ en: true, texte: t('p.modeles.test') });
            let texte: string;
            try {
              await enregistrer();
              const x = await api.quiz.tester(id);
              texte = `OK · ${(x.modele || '').replace(/^claude-/, '')} · ${(x.duree / 1000).toFixed(1)} s`;
            } catch (err) {
              texte = messageErreur(err).slice(0, 160);
            }
            setTest({ en: false, texte });
          }}
        >
          {t('p.modeles.tester')}
        </Bouton>
      </div>
      <span className="aide">{test.texte}</span>
    </div>
  );
}

export function CarteModeles() {
  const [e, setE] = useState<EtatQuiz | { erreur: string } | null>(null);
  // Copie de travail des réglages, modifiée sur place par les usages
  const r = useRef<ReglagesQuiz | null>(null);
  const [lecture, setLecture] = useState(0);
  const chemin = useRef<HTMLInputElement>(null);

  const charger = useCallback(async () => {
    try {
      const etat = await api.quiz.etat();
      r.current = JSON.parse(JSON.stringify(etat.reglages)) as ReglagesQuiz;
      setE(etat);
      setLecture((n) => n + 1);
    } catch (err) {
      setE({ erreur: messageErreur(err) });
    }
  }, []);
  useEffect(() => {
    void charger();
  }, [charger]);

  const enregistrer = useCallback(async () => {
    if (!r.current) return;
    r.current.claude.executable = (chemin.current?.value || '').trim();
    await api.quiz.reglages(r.current);
  }, []);

  let contenu;
  if (!e) contenu = <Etat genre="">{t('p.modeles.lecture')}</Etat>;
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
  else if (r.current) {
    const q = e.quota && e.quota.unifiedWindows;
    const morceaux: string[] = [];
    if (q && q.five_hour) morceaux.push(t('p.modeles.quota5h', { p: Math.round(q.five_hour.utilization * 100) }));
    if (q && q.seven_day) morceaux.push(t('p.modeles.quotaSemaine', { p: Math.round(q.seven_day.utilization * 100) }));
    const quota = morceaux.length ? t('p.modeles.quota', { detail: morceaux.join(' · ') }) : null;
    contenu = (
      <div className="modeles" key={lecture}>
        <h3>{t('p.modeles.claudeCode')}</h3>
        {e.claude.disponible ? (
          <Etat genre="ok">
            {t('p.modeles.trouve', { version: e.claude.version, executable: e.claude.executable })}
          </Etat>
        ) : (
          <Etat genre="alerte">{e.claude.erreur}</Etat>
        )}
        <label className="champ">
          <span>{t('p.modeles.chemin')}</span>
          <input
            ref={chemin}
            className="saisie"
            type="text"
            placeholder={t('p.modeles.cheminExemple')}
            spellCheck={false}
            defaultValue={r.current.claude.executable || ''}
          />
        </label>
        {quota ? <Aide>{quota}</Aide> : null}
        <h3>{t('p.modeles.parUsage')}</h3>
        <Aide>{t('p.modeles.parUsageAide')}</Aide>
        <div className="usages">
          {Object.keys(e.usages).map((id) => (
            <Usage key={id} id={id} e={e} r={r.current as ReglagesQuiz} enregistrer={enregistrer} />
          ))}
        </div>
        <div className="ligne">
          <Bouton
            genre="principal"
            onClick={async () => {
              try {
                await enregistrer();
                note(t('p.modeles.noteEnregistre'));
                void charger();
              } catch (err) {
                note(messageErreur(err), { erreur: true });
              }
            }}
          >
            {t('commun.enregistrer')}
          </Bouton>
          <Bouton genre="leger" onClick={() => void charger()}>
            {t('p.modeles.recharger')}
          </Bouton>
        </div>
        <h3>{t('p.modeles.execution')}</h3>
        <ul className="langages">
          {Object.entries(e.executeurs).map(([k, v]) => (
            <li key={k} className={v ? 'ok' : 'ko'}>
              {`${LANGAGES[k] || k} : ${v || t('p.modeles.indisponible')}`}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <Carte
      id="claude-modeles"
      icone="claude"
      titre={t('p.modeles.titre')}
      description={t('p.modeles.description')}
      large
    >
      <div className="modeles">{contenu}</div>
    </Carte>
  );
}
