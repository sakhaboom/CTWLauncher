import { BrowserWindow, ipcMain, shell } from "electron";
import { CHANNELS } from "@ctw/shared";

function senderWindow(event: Electron.IpcMainInvokeEvent): BrowserWindow | null {
  return BrowserWindow.fromWebContents(event.sender);
}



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

  ipcMain.handle(CHANNELS.openExternal, async (_event, url: string) => {
    try {
      const parsed = new URL(String(url));
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return;
      await shell.openExternal(parsed.toString());
    } catch {
      // Ignore invalid links.
    }
  });
}
