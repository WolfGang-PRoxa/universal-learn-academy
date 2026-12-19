// Cartes simples des paramètres : langue, aide, arrière-plan, affichage (thème, échelle,
// défilement, infobulles), dossier des données, à propos.

import { useEffect, useRef, useState } from 'react';

import type { ModeDefilement, Theme } from '../../../shared/api';
import { Bouton, Etat } from '../../commun/elements';
import * as infobulles from '../../commun/infobulles';
import { note } from '../../commun/notes';
import { locale, t } from '../../commun/textes';
import { Aide, api, Carte, Interrupteur, useParametres } from '../contexte';

/* -- Langue ------------------------------------------------------------------- */

export function CarteLangue() {
  const { textes } = useParametres();
  return (
    <Carte id="langue" icone="langue" titre={t('p.langue.titre')} description={t('p.langue.description')}>
      <div className="choix">
        {textes.langues.map((l) => (
          <label key={l.code}>
            <input
              type="radio"
              name="langue"
              value={l.code}
              defaultChecked={l.code === textes.langue}
              onChange={() => void api.i18n.definir(l.code)}
            />
            <span>
              <strong lang={l.code}>{l.nom}</strong>
              <span lang={l.code}>{l.code === 'fr' ? 'Interface en français' : 'English interface'}</span>
            </span>
          </label>
        ))}
      </div>
      <Aide>{t('p.langue.aide')}</Aide>
    </Carte>
  );
}

/* -- Aide : documentation et paramétrage guidé ----------------------------------- */

export function CarteAide() {
  return (
    <Carte id="aide" icone="aide" titre={t('p.aide.titre')} description={t('p.aide.description')}>
      <div className="ligne">
        <Bouton genre="principal" onClick={() => void api.aide.guide()}>
          {t('p.aide.guide')}
        </Bouton>
        <Bouton onClick={() => void api.aide.documentation()}>{t('p.aide.documentation')}</Bouton>
      </div>
      <Aide>{t('p.aide.raccourci')}</Aide>
    </Carte>
  );
}

/* -- Arrière-plan (fermeture de la fenêtre) -------------------------------------- */

export function CarteArrierePlan() {
  const { info, reglages, enregistrer } = useParametres();
  const actif = !reglages.arrierePlan || reglages.arrierePlan.fermeture !== false;
  return (
    <Carte id="arriere-plan" icone="arriere" titre={t('p.arriere.titre')} description={t('p.arriere.description')}>
      <Interrupteur titre={t('p.arriere.garder')} aide={t('p.arriere.aide')}>
        <input
          type="checkbox"
          defaultChecked={actif}
          disabled={!info.zoneNotification}
          onChange={async (e) => {
            const coche = e.currentTarget.checked;
            await enregistrer({ arrierePlan: { fermeture: coche } });
            note(t(coche ? 'p.arriere.noteGarde' : 'p.arriere.noteQuitte'));
          }}
        />
      </Interrupteur>
      {info.zoneNotification ? null : <Etat genre="alerte">{t('p.arriere.sansZone')}</Etat>}
    </Carte>
  );
}

/* -- Affichage : thème, échelle, défilement, infobulles ---------------------------- */

/** Groupe de boutons segmentés (radios), enregistré au choix. */
function Segments<V extends string>({
  nom,
  libelle,
  idLibelle,
  valeurs,
  noms,
  actuel,
  surChoix,
}: {
  nom: string;
  libelle: string;
  idLibelle: string;
  valeurs: V[];
  noms: Record<V, string>;
  actuel: V;
  surChoix: (v: V) => unknown;
}) {
  return (
    <div className="champ">
      <span id={idLibelle}>{libelle}</span>
      <div className="segments" role="radiogroup" aria-labelledby={idLibelle}>
        {valeurs.map((v) => (
          <label key={v}>
            <input type="radio" name={nom} value={v} defaultChecked={actuel === v} onChange={() => void surChoix(v)} />
            <span>{noms[v]}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export function CarteAffichage() {
  const { info, reglages, enregistrer } = useParametres();
  const affichage = reglages.affichage;

  // Thème (2.14.0) : « Selon Windows » (le système), « Clair » ou « Sombre », pour toutes les
  // fenêtres (nativeTheme.themeSource, main.ts)
  const nomsTheme: Record<Theme, string> = {
    system: t(info.plateforme === 'win32' ? 'p.theme.systemeWindows' : 'p.theme.systeme'),
    light: t('p.theme.clair'),
    dark: t('p.theme.sombre'),
  };
  // Défilement (2.14.1) : « Désactivé », « Défaut » (Chromium) ou « Fluide » (amorti à la
  // molette), dans toutes les fenêtres, tout de suite (smooth-scroll.ts, main.ts)
  const nomsDefilement: Record<ModeDefilement, string> = {
    off: t('p.scroll.off'),
    default: t('p.scroll.default'),
    smooth: t('p.scroll.smooth'),
  };

  // Délai des infobulles (2.11.0) : 0 à 2,5 s par pas de 0,1 s, 0 par défaut
  const secondes = (ms: number) =>
    t('p.infobulle.valeur', {
      s: (ms / 1000).toLocaleString(document.documentElement.lang || 'fr', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }),
    });
  const [delai, setDelai] = useState(affichage?.infobulle || 0);
  const lire = (valeur: string) => Math.round(Number(valeur) * 10) * 100;
  // Enregistré au relâchement du curseur : événement « change » du DOM (celui de React suit
  // chaque déplacement)
  const curseur = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const el = curseur.current;
    if (!el) return;
    const relache = async () => {
      const r = await enregistrer({ affichage: { infobulle: lire(el.value) } });
      const v = r.affichage?.infobulle || 0;
      infobulles.regler(v);
      note(v ? t('p.infobulle.note', { v: secondes(v) }) : t('p.infobulle.noteImmediat'));
    };
    el.addEventListener('change', relache);
    return () => el.removeEventListener('change', relache);
  });

  const pas: number[] = [];
  for (let p = 50; p <= 200; p += 10) pas.push(p);

  return (
    <Carte id="affichage" icone="echelle" titre={t('p.echelle.titre')} description={t('p.echelle.description')}>
      <Segments<Theme>
        nom="theme"
        libelle={t('p.theme.libelle')}
        idLibelle="theme-libelle"
        valeurs={['system', 'light', 'dark']}
        noms={nomsTheme}
        actuel={affichage?.theme || 'system'}
        surChoix={async (v) => {
          const r = await enregistrer({ affichage: { theme: v } });
          note(t('p.theme.note', { nom: nomsTheme[r.affichage?.theme || 'system'] }));
        }}
      />
      <Aide>{t('p.theme.aide')}</Aide>
      <label className="champ">
        <span>{t('p.echelle.libelle')}</span>
        <select
          className="saisie"
          id="echelle"
          defaultValue={String(affichage?.echelle || 0)}
          onChange={async (e) => {
            const r = await enregistrer({ affichage: { echelle: Number(e.currentTarget.value) } });
            const v = r.affichage?.echelle || 0;
            note(v ? t('p.echelle.note', { v }) : t('p.echelle.noteAuto'));
          }}
        >
          <option value="0">{t('p.echelle.auto')}</option>
          {pas.map((p) => (
            <option key={p} value={String(p)}>{`${p} %`}</option>
          ))}
        </select>
      </label>
      <Aide>{t('p.echelle.aide')}</Aide>
      <Segments<ModeDefilement>
        nom="scroll"
        libelle={t('p.scroll.libelle')}
        idLibelle="scroll-label"
        valeurs={['off', 'default', 'smooth']}
        noms={nomsDefilement}
        actuel={affichage?.scroll || 'default'}
        surChoix={async (v) => {
          const r = await enregistrer({ affichage: { scroll: v } });
          note(t('p.scroll.note', { nom: nomsDefilement[r.affichage?.scroll || 'default'] }));
        }}
      />
      <Aide>{t('p.scroll.aide')}</Aide>
      <label className="champ">
        <span>{t('p.infobulle.libelle')}</span>
        <span className="curseur-ligne">
          <input
            className="curseur"
            type="range"
            min="0"
            max="2.5"
            step="0.1"
            defaultValue={String((affichage?.infobulle || 0) / 1000)}
            aria-label={t('p.infobulle.libelle')}
            onInput={(e) => {
              const v = lire(e.currentTarget.value);
              setDelai(v);
              infobulles.regler(v);
            }}
            ref={curseur}
          />
          <output className="curseur-valeur">{secondes(delai)}</output>
        </span>
      </label>
      <Aide>{t('p.infobulle.aide')}</Aide>
    </Carte>
  );
}

/* -- Dossier des données -------------------------------------------------------------- */

export function CarteDonnees() {
  const { info, proposerRedemarrage } = useParametres();
  const v = info.versionsOutils || {};
  const date = (iso: string | undefined) =>
    iso ? new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const modes: Record<string, string> = {
    depot: t('p.donnees.modeDepot'),
    installe: v.livre
      ? t('p.donnees.modeInstalleVersion', {
          date: date(v.livre.cree),
          n: v.livre.fichiers,
          dossier: info.dossierLocal,
        })
      : t('p.donnees.modeInstalle', { dossier: info.dossierLocal }),
    developpement: t('p.donnees.modeDev'),
  };
  return (
    <Carte id="donnees" icone="dossier" titre={t('p.donnees.titre')} description={t('p.donnees.description')}>
      <p>
        {t('p.donnees.actuel') + ' '}
        <code>{info.racine || '—'}</code>
      </p>
      <Aide>{(info.modeDonnees && modes[info.modeDonnees]) || ''}</Aide>
      <div className="ligne">
        <Bouton
          onClick={async () => {
            const r = await api.donnees.choisir();
            if (!r.ok) {
              if (r.message) note(r.message, { erreur: true, duree: 6000 });
              return;
            }
            note(t(r.depot ? 'p.donnees.noteDepot' : 'p.donnees.noteChoisi'));
            proposerRedemarrage();
          }}
        >
          {t('p.donnees.choisir')}
        </Bouton>
        <Bouton
          genre="leger"
          onClick={async () => {
            const r = await api.donnees.defaut();
            note(t('p.donnees.noteDefaut', { dossier: r.ok ? r.dossier : '' }));
            proposerRedemarrage();
          }}
        >
          {t('p.donnees.defaut')}
        </Bouton>
        <Bouton
          genre="leger"
          onClick={async () => {
            const r = await api.donnees.deplacer();
            if (!r.ok) {
              if (r.message) note(r.message, { erreur: true, duree: 8000 });
              return;
            }
            note(t('p.donnees.noteDeplacer', { dossier: r.dossier }), { duree: 8000 });
            proposerRedemarrage();
          }}
        >
          {t('p.donnees.deplacer')}
        </Bouton>
        <Bouton genre="leger" onClick={() => void api.ouvrirDossier('donnees')}>
          {t('p.donnees.ouvrir')}
        </Bouton>
      </div>
      <Aide>{t('p.donnees.aide', { dossier: info.dossierParDefaut })}</Aide>
    </Carte>
  );
}

/* -- À propos ------------------------------------------------------------------------- */

export function CarteAPropos() {
  const { info } = useParametres();
  return (
    <Carte id="a-propos" icone="info" titre={t('p.apropos.titre')}>
      <p>
        {t(info.installee ? 'p.apropos.versionInstallee' : 'p.apropos.versionDev', {
          version: info.version,
          electron: info.electron,
        })}
      </p>
      <Aide>
        {t('p.apropos.parametres') + ' '}
        <code>{info.donnees}</code>
      </Aide>
      {info.journaux ? (
        <Aide>
          {t('p.apropos.journaux') + ' '}
          <code>{info.journaux}</code>
        </Aide>
      ) : null}
      <div className="ligne">
        <Bouton genre="leger" onClick={() => void api.ouvrirDossier('parametres')}>
          {t('p.apropos.ouvrirParametres')}
        </Bouton>
        {info.journal ? (
          <Bouton genre="leger" onClick={() => void api.ouvrirJournal()}>
            {t('p.apropos.ouvrirJournal')}
          </Bouton>
        ) : null}
        {info.journaux ? (
          <Bouton genre="leger" onClick={() => void api.ouvrirDossier('journaux')}>
            {t('p.apropos.ouvrirJournaux')}
          </Bouton>
        ) : null}
        <Bouton genre="leger" onClick={() => void api.redemarrer()}>
          {t('p.apropos.redemarrer')}
        </Bouton>
      </div>
      {/* Signaler un problème (2.14.0) : issue préremplie sur le dépôt public, sans compte ici */}
      <Aide>{t('p.apropos.signalerAide')}</Aide>
      <div className="ligne">
        <Bouton onClick={() => void api.signaler()}>{t('p.apropos.signaler')}</Bouton>
      </div>
    </Carte>
  );
}
