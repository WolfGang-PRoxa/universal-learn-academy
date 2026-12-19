// Electron hors de l'application (tests unitaires, vitest.config.mts) : le paquet « electron »
// ne donne sous Node que le chemin de l'exécutable. Les modules testés n'utilisent Electron
// qu'au moment des appels qui le demandent : ces objets suffisent à les charger.

const nonDisponible = (nom: string) => () => {
  throw new Error(`Electron non disponible dans les tests (${nom})`);
};

export const app = {
  isPackaged: false,
  getVersion: () => '0.0.0-test',
  getAppPath: () => process.cwd(),
  getPath: nonDisponible('app.getPath'),
  on: () => app,
  once: () => app,
};
export const ipcMain = { handle: () => {}, removeHandler: () => {}, on: () => {} };
export const shell = { openPath: nonDisponible('shell.openPath'), openExternal: nonDisponible('shell.openExternal') };
export const dialog = {};
export const nativeTheme = { shouldUseDarkColors: false, themeSource: 'system' };
export const screen = {};
export const safeStorage = { isEncryptionAvailable: () => false };
export const BrowserWindow = { getAllWindows: () => [] };
export const Notification = { isSupported: () => false };
export const webContents = { getAllWebContents: () => [] };
export const webFrameMain = {};
export const session = {};
export const net = {};
export const powerMonitor = { on: () => {} };
export default { app, ipcMain, shell, dialog, nativeTheme, screen, safeStorage, BrowserWindow };
