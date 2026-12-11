export type ConfigEntry = {
  name: string;
  value: unknown;
};

export type ErrorToastType = "error" | "notification";

export interface DownloadStatus {
  active: boolean;
  title: string;
  /** null, если размер неизвестен — полоса без процентов по байтам */
  loadedBytes: number | null;
  totalBytes: number | null;
  /** Сколько файлов уже готово. null, если шаг не считается файлами. */
  completedItems?: number | null;
  /** Сколько файлов всего на этом шаге. */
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
  /** Путь внутри сборки, например mods/create.jar */
  path: string;
  /** Имя файла без папки */
  name: string;
  size: number;
  /** Размер локальной копии, null если файла нет */
  localSize: number | null;
  state: PackFileState;
}

export interface PackInfo {
  /** Удалось ли прочитать манифест с сервера сборки */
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
}
