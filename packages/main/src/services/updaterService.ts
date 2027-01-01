import { app } from "electron";
import { autoUpdater } from "electron-updater";
import { CHANNELS } from "@ctw/shared";
import type { UpdateInfo } from "@ctw/shared";
import { getMainWindow } from "../window/createWindow";
import { sendError } from "./notifyService";
import Status from "./statusService";

let manualCheck = false;
let autoInstallTimer: NodeJS.Timeout | null = null;
let downloadedVersion: string | undefined;
let installing = false;

const AUTO_INSTALL_DELAY_MS = 4200;
const INSTALL_LAUNCH_DELAY_MS = 1100;

function formatMb(bytes: number): string {
  const value = Math.max(0, bytes) / (1024 * 1024);
  return value.toFixed(1).replace(".", ",");
}

function clearAutoInstallTimer(): void {
  if (autoInstallTimer) {
    clearTimeout(autoInstallTimer);
    autoInstallTimer = null;
  }
}

/**
 * После фоновой загрузки NSIS-обновление запускается в silent-режиме:
 * мастер установки не открывается, а лаунчер сам перезапускает себя.
 * Если в этот момент запущена игра, установку ждём до её закрытия.
 */
function scheduleSilentInstall(): void {
  if (installing || autoInstallTimer) return;

  const tryInstall = () => {
    autoInstallTimer = null;
    if (Status.getStatus()) {
      autoInstallTimer = setTimeout(tryInstall, 4000);
      return;
    }

    installing = true;
    push({ state: "installing", version: downloadedVersion });
    autoInstallTimer = setTimeout(() => {
      autoInstallTimer = null;
      if (Status.getStatus()) {
        installing = false;
        push({ state: "downloaded", version: downloadedVersion });
        scheduleSilentInstall();
        return;
      }
      try {
        // isSilent = true: без окна установщика и без кликов.
        // isForceRunAfter = true: после установки лаунчер запустится сам.
        autoUpdater.quitAndInstall(true, true);
      } catch (error) {
        installing = false;
        push({
          state: "error",
          version: downloadedVersion,
          message: error instanceof Error ? error.message : String(error),
        });
      }
    }, INSTALL_LAUNCH_DELAY_MS);
  };

  autoInstallTimer = setTimeout(tryInstall, AUTO_INSTALL_DELAY_MS);
}

function push(info: UpdateInfo): void {
  const window = getMainWindow();
  if (!window || window.isDestroyed() || window.webContents.isDestroyed()) return;
  try {
    window.webContents.send(CHANNELS.updateStatus, info);
  } catch (error) {
    console.warn("[CTW] не удалось отправить статус обновления:", error);
  }
}


export function setupAutoUpdater(): void {
  // Проверяем и скачиваем обновление сами, прямо внутри лаунчера.
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.autoRunAppAfterInstall = true;
  autoUpdater.allowPrerelease = false;
  autoUpdater.allowDowngrade = false;

  autoUpdater.on("checking-for-update", () => push({ state: "checking" }));

  autoUpdater.on("update-available", (info) => {
    downloadedVersion = info.version;
    push({ state: "available", version: info.version });
  });

  autoUpdater.on("update-not-available", () => {
    push({ state: "none" });
    if (manualCheck) {
      manualCheck = false;
      sendError("Уже последняя версия лаунчера", "notification");
    }
  });

  autoUpdater.on("download-progress", (progress) => {
    push({
      state: "downloading",
      version: downloadedVersion,
      percent: Math.round(progress.percent),
      message: `${formatMb(progress.transferred)} / ${formatMb(progress.total)} МБ`,
    });
  });

  autoUpdater.on("update-downloaded", (info) => {
    downloadedVersion = info.version;
    push({ state: "downloaded", version: info.version });
    scheduleSilentInstall();
  });

  autoUpdater.on("error", (error) => {
    clearAutoInstallTimer();
    installing = false;
    push({ state: "error", message: error?.message ?? "Неизвестная ошибка" });
    if (manualCheck) {
      manualCheck = false;
      sendError(
        `Не удалось проверить обновления: ${error?.message ?? "неизвестная ошибка"}`,
        "notification"
      );
    }
  });

  
  if (app.isPackaged) {
    void autoUpdater.checkForUpdates().catch(() => undefined);
  }
}

export function checkForUpdatesManually(): void {
  manualCheck = true;
  void autoUpdater.checkForUpdates().catch(() => {
    manualCheck = false;
  });
}

export function downloadUpdate(): void {
  if (installing) return;
  void autoUpdater.downloadUpdate().catch((error) => {
    push({ state: "error", message: error instanceof Error ? error.message : String(error) });
  });
}

export function installUpdate(): void {
  if (installing) return;
  installing = true;
  clearAutoInstallTimer();
  push({ state: "installing", version: downloadedVersion });
  autoUpdater.quitAndInstall(true, true);
}
