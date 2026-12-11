import { ipcMain } from "electron";
import { CHANNELS } from "@jenison/shared";
import {
  checkForUpdatesManually,
  downloadUpdate,
  installUpdate,
} from "../../services/updaterService";

export function registerUpdateHandlers(): void {
  ipcMain.handle(CHANNELS.checkForUpdates, () => {
    checkForUpdatesManually();
  });

  ipcMain.handle(CHANNELS.downloadUpdate, () => {
    downloadUpdate();
  });

  ipcMain.handle(CHANNELS.installUpdate, () => {
    installUpdate();
  });
}
