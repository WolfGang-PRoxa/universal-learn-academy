// Pont sécurisé entre la fenêtre de choix de la langue et le processus principal :
// window.choixLangue (contrat : src/shared/api.ts).

import { contextBridge, ipcRenderer } from 'electron';

import type { ChoixLangueApi, IpcArgs, IpcChannel, IpcResult } from '../shared/api';

const appeler = <K extends IpcChannel>(canal: K, ...args: IpcArgs<K>): Promise<IpcResult<K>> =>
  ipcRenderer.invoke(canal, ...args);

const api: ChoixLangueApi = {
  infos: () => appeler('langue:infos'),
  choisir: (code) => appeler('langue:choisir', code),
  taille: (hauteur) => appeler('langue:taille', hauteur),
};

contextBridge.exposeInMainWorld('choixLangue', api);
