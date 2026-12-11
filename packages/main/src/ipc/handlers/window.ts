import { BrowserWindow, ipcMain } from "electron";
import { CHANNELS } from "@jenison/shared";

function senderWindow(event: Electron.IpcMainInvokeEvent): BrowserWindow | null {
  return BrowserWindow.fromWebContents(event.sender);
}

/**
 * Управление окном из собственной шапки.
 * Окно создаётся без системной рамки (frame: false), поэтому кнопки
 * свернуть / развернуть / закрыть живут в renderer.
 */
export function registerWindowHandlers(): void {
  ipcMain.handle(CHANNELS.windowMinimize, (event) => {
    senderWindow(event)?.minimize();
  });

  ipcMain.handle(CHANNELS.windowToggleMaximize, (event) => {
    const win = senderWindow(event);
    if (!win) return;

    if (win.isMaximized()) {
      win.unmaximize();
      return;
    }

    win.maximize();
  });

  ipcMain.handle(CHANNELS.windowClose, (event) => {
    senderWindow(event)?.close();
  });
}
