import { ipcMain } from "electron";
import { CHANNELS } from "@jenison/shared";
import { openGameDir, openGameLogs, openLauncherDir, openModsDir } from "../../services/paths";

export function registerFilesystemHandlers(): void {
  ipcMain.handle(CHANNELS.openLauncherDir, () => {
    openLauncherDir();
  });

  ipcMain.handle(CHANNELS.openGameDir, () => {
    return openGameDir();
  });

  ipcMain.handle(CHANNELS.openGameLogs, () => {
    return openGameLogs();
  });

  ipcMain.handle(CHANNELS.openModsDir, () => {
    return openModsDir();
  });
}
