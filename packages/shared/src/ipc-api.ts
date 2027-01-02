export type ConfigEntry = {
  name: string;
  value: unknown;
};

export type ErrorToastType = "error" | "notification";

export interface DownloadStatus {
  active: boolean;
  title: string;
  
  loadedBytes: number | null;
  totalBytes: number | null;
  
  completedItems?: number | null;
  
  totalItems?: number | null;
}

export interface LauncherServerInfo {
  ip: string;
  lable: string;
}

export interface LauncherInfo {
  appVersion: string;
  mcVersion: string;
  loader: string;
  loaderVersion: string;
  servers: LauncherServerInfo[];
}

export type PackFileState = "ok" | "missing" | "stale";

export interface PackFile {
  
  path: string;
  
  name: string;
  size: number;
  
  localSize: number | null;
  state: PackFileState;
}

export interface PackInfo {
  
  online: boolean;
  files: PackFile[];
  totalBytes: number;
  installed: number;
}

export interface DiskSpace {
  free: number;
  total: number;
}

export interface LogBundle {  /** Путь к собранному zip */
  path: string;
  files: number;
  bytes: number;
}

export type UpdateState =
  | "checking"
  | "available"
  | "downloading"
  | "downloaded"
  | "installing"
  | "none"
  | "error";

export interface UpdateInfo {
  state: UpdateState;
  version?: string;
  percent?: number;
  message?: string;
}

export interface LastLaunch {
  at: string;
  java: string;
  mcVersion: string;
  loader: string;
  loaderVersion?: string;
  nickname: string;
  ramMb: number;
  disableDownload: boolean;
  extraJvmArgs: string[];
  resolution: { width: number; height: number; fullscreen: boolean };
}

export interface LauncherAPI {  /** Состояние входа в аккаунт сайта (проверяется в main перед запуском игры). */
  setAuthStatus: (
    isAuth: boolean,
    token: string,
    username: string
  ) => Promise<void>;
  minimizeWindow: () => Promise<void>;
  toggleMaximizeWindow: () => Promise<void>;
  closeWindow: () => Promise<void>;
  onWindowMaximized: (callback: (maximized: boolean) => void) => () => void;
  openModsDir: () => Promise<void>;
  getConfigs: () => Promise<Record<string, unknown>>;
  runMinecraft: () => Promise<void>;
  stopMinecraft: () => Promise<boolean>;
  canStopMinecraft: () => Promise<boolean>;
  openLauncherDir: () => Promise<void>;
  addToConfigs: (params: ConfigEntry[]) => Promise<void>;
  getMemSize: () => Promise<number>;
  onError: (
    callback: (message: string, type: ErrorToastType) => void
  ) => () => void;
  onDownloadStatus: (
    callback: (status: DownloadStatus) => void
  ) => () => void;
  onMinecraft: (
    callback: (status: boolean, canStop?: boolean) => void
  ) => () => void;
  downloadMinecraft: () => Promise<void>;
  getStatus: () => Promise<boolean>;
  getLauncherInfo: () => Promise<LauncherInfo>;
  getPackInfo: () => Promise<PackInfo>;
  syncPack: () => Promise<void>;
  getDiskSpace: () => Promise<DiskSpace>;
  collectLogs: () => Promise<LogBundle>;
  getLastLaunch: () => Promise<LastLaunch | null>;
  revealLastLaunch: () => Promise<void>;
  pickJavaPath: () => Promise<string | null>;
  checkForUpdates: () => Promise<void>;
  downloadUpdate: () => Promise<void>;
  installUpdate: () => Promise<void>;
  onUpdate: (callback: (info: UpdateInfo) => void) => () => void;
  openGameDir: () => Promise<void>;
  openGameLogs: () => Promise<void>;
  openExternal: (url: string) => Promise<void>;
}
