// Ponts exposés aux fenêtres par src/preload (contrat : src/shared/api.ts).

import type { ChoixLangueApi, PropositionApi, StudiesApi } from '../shared/api';

declare global {
  interface Window {
    studies: StudiesApi;
    choixLangue: ChoixLangueApi;
    proposition: PropositionApi;
  }
}
