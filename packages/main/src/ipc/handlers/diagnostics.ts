import { ipcMain, shell } from "electron";
import { CHANNELS } from "@ctw/shared";
import type { LastLaunch } from "@ctw/shared";
import { launchLogPath, readLaunchLog } from "../../services/launchLog";

export function registerDiagnosticsHandlers(): void {
  ipcMain.handle(CHANNELS.getLastLaunch, (): LastLaunch | null => readLaunchLog());

  ipcMain.handle(CHANNELS.revealLastLaunch, () => {
    try {
      shell.showItemInFolder(launchLogPath());
    } catch {
    }
  });
}
