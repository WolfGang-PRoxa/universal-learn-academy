// Fenêtre au lancement : agrandie, ou taille et position choisies dans un cadre où les écrans
// sont représentés à l'échelle (repris de CV Studio) : le rectangle de la future fenêtre se
// déplace et se redimensionne à la souris ou au clavier (flèches ; Maj : pas de 50 px ; Alt :
// redimensionner).

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as PointerEventReact,
  type Ref,
} from 'react';

import type { Ecran, Rectangle } from '../../../shared/api';
import { Bouton } from '../../commun/elements';
import { note } from '../../commun/notes';
import { antiRebond, t } from '../../commun/textes';
import { Aide, api, Carte, useParametres } from '../contexte';

const MIN = { width: 640, height: 480 };
const POIGNEES = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
type Cote = 'x' | 'y' | 'width' | 'height';

export interface PoigneeCadre {
  /** Applique ces bornes (dans les limites du bureau) et renvoie le résultat. */
  fixer: (suite: Partial<Rectangle>) => Rectangle;
  bornes: () => Rectangle;
}

function CadreFenetre({
  ecrans,
  bornes,
  surChangement,
  surFin,
  ref,
}: {
  ecrans: Ecran[];
  bornes: Rectangle;
  surChangement: (r: Rectangle) => void;
  surFin: (r: Rectangle) => void;
  ref: Ref<PoigneeCadre>;
}) {
  const bureau = useMemo(
    () =>
      ecrans.reduce(
        (acc, e) => ({
          gauche: Math.min(acc.gauche, e.bounds.x),
          haut: Math.min(acc.haut, e.bounds.y),
          droite: Math.max(acc.droite, e.bounds.x + e.bounds.width),
          bas: Math.max(acc.bas, e.bounds.y + e.bounds.height),
        }),
        { gauche: Infinity, haut: Infinity, droite: -Infinity, bas: -Infinity },
      ),
    [ecrans],
  );
  const largeurBureau = bureau.droite - bureau.gauche;
  const hauteurBureau = bureau.bas - bureau.haut;

  const borner = useCallback(
    (r: Rectangle): Rectangle => {
      const width = Math.min(Math.max(r.width, MIN.width), largeurBureau);
      const height = Math.min(Math.max(r.height, MIN.height), hauteurBureau);
      const x = Math.min(Math.max(r.x, bureau.gauche), bureau.droite - width);
      const y = Math.min(Math.max(r.y, bureau.haut), bureau.bas - height);
      return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) };
    },
    [bureau, largeurBureau, hauteurBureau],
  );

  // Le rectangle courant, aussi gardé hors de l'état pour les gestes en cours
  const [rect, setRectEtat] = useState<Rectangle>(() => ({ ...bornes }));
  const courant = useRef(rect);
  const setRect = (r: Rectangle) => {
    courant.current = r;
    setRectEtat(r);
  };
  useImperativeHandle(ref, () => ({
    fixer(suite) {
      const r = borner({ ...courant.current, ...suite });
      setRect(r);
      return r;
    },
    bornes: () => ({ ...courant.current }),
  }));

  // Échelle : le bureau tient dans la largeur du cadre, 300 px de haut au plus
  const element = useRef<HTMLDivElement>(null);
  const [echelle, setEchelle] = useState(1);
  useLayoutEffect(() => {
    const el = element.current;
    if (!el) return;
    const disposer = () => setEchelle(Math.min((el.clientWidth || 560) / largeurBureau, 300 / hauteurBureau));
    disposer();
    const observateur = new ResizeObserver(disposer);
    observateur.observe(el);
    return () => observateur.disconnect();
  }, [largeurBureau, hauteurBureau]);

  const fenetre = useRef<HTMLDivElement>(null);
  const [actif, setActif] = useState(false);
  const saisir = (ev: PointerEventReact<HTMLDivElement>) => {
    ev.preventDefault();
    const el = fenetre.current;
    if (!el) return;
    const dir = (ev.target as HTMLElement).dataset.dir || 'deplacer';
    const depart = { px: ev.clientX, py: ev.clientY, rect: { ...courant.current } };
    el.setPointerCapture(ev.pointerId);
    setActif(true);
    const bouger = (m: PointerEvent) => {
      const dx = (m.clientX - depart.px) / echelle;
      const dy = (m.clientY - depart.py) / echelle;
      const r = { ...depart.rect };
      if (dir === 'deplacer') {
        r.x += dx;
        r.y += dy;
      } else {
        if (dir.includes('e')) r.width = depart.rect.width + dx;
        if (dir.includes('s')) r.height = depart.rect.height + dy;
        if (dir.includes('w')) {
          const w = Math.max(MIN.width, depart.rect.width - dx);
          r.x = depart.rect.x + (depart.rect.width - w);
          r.width = w;
        }
        if (dir.includes('n')) {
          const hh = Math.max(MIN.height, depart.rect.height - dy);
          r.y = depart.rect.y + (depart.rect.height - hh);
          r.height = hh;
        }
      }
      const b = borner(r);
      setRect(b);
      surChangement(b);
    };
    const lacher = () => {
      el.removeEventListener('pointermove', bouger);
      el.removeEventListener('pointerup', lacher);
      el.removeEventListener('pointercancel', lacher);
      setActif(false);
      surFin(courant.current);
    };
    el.addEventListener('pointermove', bouger);
    el.addEventListener('pointerup', lacher);
    el.addEventListener('pointercancel', lacher);
  };

  const touches: Record<string, [number, number]> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  };

  return (
    <div className="cadre" ref={element}>
      <div
        className="cadre-surface"
        style={{ width: `${largeurBureau * echelle}px`, height: `${hauteurBureau * echelle}px` }}
      >
        {ecrans.map((e) => (
          <div
            key={e.index}
            className={`cadre-ecran${e.primary ? ' principal' : ''}`}
            style={{
              left: `${(e.bounds.x - bureau.gauche) * echelle}px`,
              top: `${(e.bounds.y - bureau.haut) * echelle}px`,
              width: `${e.bounds.width * echelle}px`,
              height: `${e.bounds.height * echelle}px`,
            }}
          >
            <span>{`${t(e.primary ? 'p.fenetre.ecranPrincipal' : 'p.fenetre.ecran', { n: e.index })} · ${e.bounds.width}×${e.bounds.height}`}</span>
          </div>
        ))}
        <div
          ref={fenetre}
          className={actif ? 'cadre-fenetre actif' : 'cadre-fenetre'}
          tabIndex={0}
          aria-label={t('p.fenetre.cadreAria')}
          style={{
            left: `${(rect.x - bureau.gauche) * echelle}px`,
            top: `${(rect.y - bureau.haut) * echelle}px`,
            width: `${rect.width * echelle}px`,
            height: `${rect.height * echelle}px`,
          }}
          onPointerDown={saisir}
          onKeyDown={(ev) => {
            const touche = touches[ev.key];
            if (!touche) return;
            ev.preventDefault();
            const pas = ev.shiftKey ? 50 : 10;
            const [dx, dy] = touche;
            const r = { ...courant.current };
            if (ev.altKey) {
              r.width += dx * pas;
              r.height += dy * pas;
            } else {
              r.x += dx * pas;
              r.y += dy * pas;
            }
            const b = borner(r);
            setRect(b);
            surChangement(b);
            surFin(b);
          }}
        >
          <span className="etiquette">{`${Math.round(rect.width)} × ${Math.round(rect.height)}`}</span>
          {POIGNEES.map((d) => (
            <span key={d} className={`poignee ${d}`} data-dir={d}></span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CarteFenetre() {
  const { reglages, enregistrer } = useParametres();
  const [mode, setMode] = useState(reglages.fenetre.mode);
  const [ecrans, setEcrans] = useState<Ecran[] | null>(null);
  const cadre = useRef<PoigneeCadre>(null);
  const champs = useRef<Partial<Record<Cote, HTMLInputElement | null>>>({});

  const garder = useMemo(
    () => antiRebond((b: Rectangle) => void enregistrer({ fenetre: { mode: 'personnalisee', bornes: b } }), 250),
    [enregistrer],
  );
  // Les champs suivent le cadre, sauf celui qu'on est en train de taper
  const synchroniser = useCallback((b: Rectangle) => {
    for (const k of ['width', 'height', 'x', 'y'] as Cote[]) {
      const c = champs.current[k];
      if (c && document.activeElement !== c) c.value = String(b[k]);
    }
  }, []);

  useEffect(() => {
    if (mode !== 'personnalisee' || ecrans) return;
    void api.ecrans().then(setEcrans);
  }, [mode, ecrans]);
  useEffect(() => {
    if (ecrans && cadre.current) synchroniser(cadre.current.bornes());
  }, [ecrans, synchroniser]);

  const champ = (cle: Cote, libelle: string) => (
    <label className="champ">
      <span>{libelle + ' (px)'}</span>
      <input
        ref={(el) => {
          champs.current[cle] = el;
        }}
        className="saisie"
        type="number"
        step={1}
        defaultValue={reglages.fenetre.bornes[cle]}
        onInput={(e) => {
          const v = Number.parseInt(e.currentTarget.value, 10);
          if (!Number.isFinite(v) || !cadre.current) return;
          garder(cadre.current.fixer({ [cle]: v }));
        }}
        onBlur={() => cadre.current && synchroniser(cadre.current.bornes())}
      />
    </label>
  );

  const option = (valeur: 'agrandie' | 'personnalisee', titre: string, description: string) => (
    <label>
      <input
        type="radio"
        name="fenetre"
        value={valeur}
        defaultChecked={reglages.fenetre.mode === valeur}
        onChange={async () => {
          await enregistrer({ fenetre: { mode: valeur } });
          setMode(valeur);
          note(t('p.fenetre.noteProchain'));
        }}
      />
      <span>
        <strong>{titre}</strong>
        <span>{description}</span>
      </span>
    </label>
  );

  return (
    <Carte id="fenetre" icone="ecran" titre={t('p.fenetre.titre')} description={t('p.fenetre.description')} large>
      <div className="choix">
        {option('agrandie', t('p.fenetre.agrandie'), t('p.fenetre.agrandieAide'))}
        {option('personnalisee', t('p.fenetre.perso'), t('p.fenetre.persoAide'))}
      </div>
      <div className="carte-perso" hidden={mode !== 'personnalisee'}>
        <Aide>{t('p.fenetre.cadreAide')}</Aide>
        <div>
          {ecrans ? (
            <CadreFenetre
              ref={cadre}
              ecrans={ecrans}
              bornes={reglages.fenetre.bornes}
              surChangement={synchroniser}
              surFin={garder}
            />
          ) : null}
        </div>
        <div className="grille-4">
          {champ('width', t('p.fenetre.largeur'))}
          {champ('height', t('p.fenetre.hauteur'))}
          {champ('x', t('p.fenetre.x'))}
          {champ('y', t('p.fenetre.y'))}
        </div>
        <div className="ligne">
          <Bouton
            onClick={async () => {
              const b = await api.bornesActuelles();
              if (!b || !cadre.current) return;
              const r = cadre.current.fixer(b);
              synchroniser(r);
              await enregistrer({ fenetre: { mode: 'personnalisee', bornes: r } });
              note(t('p.fenetre.noteReprise'));
            }}
          >
            {t('p.fenetre.reprendre')}
          </Bouton>
        </div>
      </div>
    </Carte>
  );
}
