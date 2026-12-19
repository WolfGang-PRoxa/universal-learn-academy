// Pont sécurisé entre la fenêtre de proposition de synchronisation et le processus principal :
// window.proposition (contrat : src/shared/api.ts).

import { contextBridge, ipcRenderer } from 'electron';

import type { PropositionApi, IpcArgs, IpcChannel, IpcResult } from '../shared/api';

const appeler = <K extends IpcChannel>(canal: K, ...args: IpcArgs<K>): Promise<IpcResult<K>> =>
  ipcRenderer.invoke(canal, ...args);

const api: PropositionApi = {
  infos: () => appeler('proposition:infos'),
  repondre: (choix) => appeler('proposition:repondre', choix),
  taille: (hauteur) => appeler('proposition:taille', hauteur),
};

contextBridge.exposeInMainWorld('proposition', api);
