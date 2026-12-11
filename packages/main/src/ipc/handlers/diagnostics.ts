import { ipcMain, shell } from "electron";
import { CHANNELS } from "@jenison/shared";
import type { LastLaunch } from "@jenison/shared";
import { launchLogPath, readLaunchLog } from "../../services/launchLog";

export function registerDiagnosticsHandlers(): void {
  ipcMain.handle(CHANNELS.getLastLaunch, (): LastLaunch | null => readLaunchLog());

  ipcMain.handle(CHANNELS.revealLastLaunch, () => {
    try {
      shell.showItemInFolder(launchLogPath());
    } catch {
      // файла ещё нет — показывать нечего
    }
  });
}
