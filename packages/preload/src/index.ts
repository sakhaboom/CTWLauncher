import { contextBridge, ipcRenderer } from "electron";
import { CHANNELS } from "@ctw/shared";
import type {
  ConfigEntry,
  DownloadStatus,
  ErrorToastType,
  LauncherAPI,
  UpdateInfo,
} from "@ctw/shared";

const launcherAPI: LauncherAPI = {
  setAuthStatus: (isAuth: boolean, token: string, username: string) =>
    ipcRenderer.invoke(CHANNELS.setAuthStatus, isAuth, token, username),
  minimizeWindow: () => ipcRenderer.invoke(CHANNELS.windowMinimize),
  toggleMaximizeWindow: () => ipcRenderer.invoke(CHANNELS.windowToggleMaximize),
  closeWindow: () => ipcRenderer.invoke(CHANNELS.windowClose),
  onWindowMaximized: (callback: (maximized: boolean) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, maximized: boolean) =>
      callback(maximized);
    ipcRenderer.on(CHANNELS.windowMaximized, listener);

    return () => {
      ipcRenderer.removeListener(CHANNELS.windowMaximized, listener);
    };
  },
  openModsDir: () => ipcRenderer.invoke(CHANNELS.openModsDir),
  getConfigs: () => ipcRenderer.invoke(CHANNELS.getConfigs),
  runMinecraft: () => ipcRenderer.invoke(CHANNELS.runMinecraft),
  stopMinecraft: () => ipcRenderer.invoke(CHANNELS.stopMinecraft),
  canStopMinecraft: () => ipcRenderer.invoke(CHANNELS.canStopMinecraft),
  openLauncherDir: () => ipcRenderer.invoke(CHANNELS.openLauncherDir),
  addToConfigs: (params: ConfigEntry[]) =>
    ipcRenderer.invoke(CHANNELS.addToConfigs, params),
  getMemSize: () => ipcRenderer.invoke(CHANNELS.getMemSize),
  onError: (callback: (message: string, type: ErrorToastType) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, message: string, type: ErrorToastType) =>
      callback(message, type);

    ipcRenderer.on(CHANNELS.showErrorToast, listener);

    return () => {
      ipcRenderer.removeListener(CHANNELS.showErrorToast, listener);
    };
  },
  onDownloadStatus: (callback: (status: DownloadStatus) => void) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      status: DownloadStatus
    ) => {
      callback(status);
    };

    ipcRenderer.on(CHANNELS.showDownloadStatus, listener);

    return () => {
      ipcRenderer.removeListener(CHANNELS.showDownloadStatus, listener);
    };
  },
  onMinecraft: (callback: (status: boolean, canStop?: boolean) => void) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      status: boolean,
      canStop?: boolean
    ) => {
      callback(status, canStop);
    };

    ipcRenderer.on(CHANNELS.launchMinecraft, listener);

    return () => {
      ipcRenderer.removeListener(CHANNELS.launchMinecraft, listener);
    };
  },
  downloadMinecraft: async () => {
    await ipcRenderer.invoke(CHANNELS.downloadMinecraft);
  },
  getStatus: async () => {
    return await ipcRenderer.invoke(CHANNELS.isLaunched);
  },
  getLauncherInfo: () => ipcRenderer.invoke(CHANNELS.getLauncherInfo),
  getPackInfo: () => ipcRenderer.invoke(CHANNELS.getPackInfo),
  syncPack: () => ipcRenderer.invoke(CHANNELS.syncPack),
  getDiskSpace: () => ipcRenderer.invoke(CHANNELS.getDiskSpace),
  collectLogs: () => ipcRenderer.invoke(CHANNELS.collectLogs),
  getLastLaunch: () => ipcRenderer.invoke(CHANNELS.getLastLaunch),
  revealLastLaunch: () => ipcRenderer.invoke(CHANNELS.revealLastLaunch),
  pickJavaPath: () => ipcRenderer.invoke(CHANNELS.pickJavaPath),
  checkForUpdates: () => ipcRenderer.invoke(CHANNELS.checkForUpdates),
  downloadUpdate: () => ipcRenderer.invoke(CHANNELS.downloadUpdate),
  installUpdate: () => ipcRenderer.invoke(CHANNELS.installUpdate),
  onUpdate: (callback: (info: UpdateInfo) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, info: UpdateInfo) => callback(info);
    ipcRenderer.on(CHANNELS.updateStatus, listener);

    return () => {
      ipcRenderer.removeListener(CHANNELS.updateStatus, listener);
    };
  },
  openGameDir: () => ipcRenderer.invoke(CHANNELS.openGameDir),
  openGameLogs: () => ipcRenderer.invoke(CHANNELS.openGameLogs),
  openExternal: (url: string) => ipcRenderer.invoke(CHANNELS.openExternal, url),
};

contextBridge.exposeInMainWorld("launcherAPI", launcherAPI);
