import { app } from "electron";
import { autoUpdater } from "electron-updater";
import { CHANNELS } from "@jenison/shared";
import type { UpdateInfo } from "@jenison/shared";
import properties from "../config/launcherProperties";
import { getMainWindow } from "../window/createWindow";
import { sendError } from "./notifyService";

let manualCheck = false;

function push(info: UpdateInfo): void {
  const window = getMainWindow();
  if (!window || window.isDestroyed() || window.webContents.isDestroyed()) return;
  try {
    window.webContents.send(CHANNELS.updateStatus, info);
  } catch (error) {
    console.warn("[CTW] не удалось отправить статус обновления:", error);
  }
}

/** Обновления показывает баннер в интерфейсе, без нативных диалогов. */
export function setupAutoUpdater(): void {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on("checking-for-update", () => push({ state: "checking" }));

  autoUpdater.on("update-available", (info) => {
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
      percent: Math.round(progress.percent),
      message: `${progress.transferred} / ${progress.total}`,
    });
  });

  autoUpdater.on("update-downloaded", (info) => {
    push({ state: "downloaded", version: info.version });
  });

  autoUpdater.on("error", (error) => {
    push({ state: "error", message: error?.message ?? "Неизвестная ошибка" });
    if (manualCheck) {
      manualCheck = false;
      sendError(
        `Не удалось проверить обновления: ${error?.message ?? "неизвестная ошибка"}`,
        "notification"
      );
    }
  });

  try {
    autoUpdater.setFeedURL({
      provider: "generic",
      url: properties.url,
    });
  } catch (error) {
    console.warn("[CTW] не удалось задать адрес обновлений:", error);
  }

  // В dev-режиме сервера обновлений нет — не шумим.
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
  void autoUpdater.downloadUpdate().catch((error) => {
    push({ state: "error", message: error instanceof Error ? error.message : String(error) });
  });
}

export function installUpdate(): void {
  autoUpdater.quitAndInstall(false, true);
}
