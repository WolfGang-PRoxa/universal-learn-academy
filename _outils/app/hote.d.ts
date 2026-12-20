// Ce que l'application installée (l'hôte, app/src/main/main.ts : HoteEtudes) publie pour le
// programme des outils dans global.studiesHote. Vu d'ici, tout est facultatif : sans hôte
// (lancer-app.bat, programme seul) ou avec une version plus ancienne de l'application, le
// programme garde son comportement d'avant.

import type { BrowserWindow, Rectangle } from 'electron';

export type Langue = 'fr' | 'en';

export interface OptionsErreur {
  title?: string;
  message?: string;
  detail?: string;
  /** Cause technique, notée dans le journal et dans « Copier les détails ». */
  error?: unknown;
  scope?: string;
  parent?: BrowserWindow | null;
  type?: 'none' | 'info' | 'error' | 'question' | 'warning';
  buttons?: string[];
  cancelId?: number;
  /** L'appelant a déjà noté l'erreur dans le journal. */
  logged?: boolean;
}

type Journal = (portee: string, ...args: unknown[]) => void;

export interface HoteEtudes {
  version?: string;
  idApp?: string;
  nom?: string;
  racine?: string;
  /** Fenêtre principale au lancement. */
  etatFenetre?: () => { bornes: Rectangle; agrandie: boolean };
  /** Échelle de l'interface (facteur, 1 = 100 %) et abonnement à ses changements. */
  echelle?: () => number;
  surEchelle?: (fn: (facteur: number) => void) => void;
  ouvrirParametres?: (section?: string) => void;
  verifierMiseAJour?: () => void;
  garderEnArrierePlan?: () => boolean;
  fenetreCachee?: () => void;
  quitterAnnule?: () => void;
  montrerFenetre?: () => void;
  synchroniserMaintenant?: () => void;
  langue?: () => Langue;
  surLangue?: (fn: (code: Langue) => void) => void;
  ouvrirDocumentation?: (page?: string) => void;
  ouvrirGuide?: () => void;
  quitterApplication?: () => void;
  log?: { info: Journal; warn: Journal; error: Journal };
  showError?: (options: OptionsErreur) => Promise<number>;
  reportProblem?: () => Promise<boolean>;
  logFile?: () => string;
}

declare global {
  var studiesHote: HoteEtudes | undefined;
}
