import { app, BrowserWindow } from "electron";
import { join } from "path";
import { isQuitting, setQuitting } from "../services/appState";
import { showTrayHint } from "../services/trayService";
import { loadWindowState, trackWindowState } from "../services/windowState";
import configService from "../services/configService";

let win: BrowserWindow | null = null;
let hiddenForGame = false;

export function getMainWindow(): BrowserWindow | null {
  return win;
}

export function isHiddenForGame(): boolean {
  return hiddenForGame;
}

export function hideMainWindow(): void {
  hiddenForGame = true;
  for (const window of BrowserWindow.getAllWindows()) {
    window.hide();
  }
}

/** Показать окно из трея или после выхода из игры. */
export function restoreWindow(): void {
  hiddenForGame = false;

  const windows = BrowserWindow.getAllWindows();
  if (windows.length === 0) {
    createWindow();
    return;
  }

  for (const window of windows) {
    if (window.isMinimized()) window.restore();
    if (!window.isVisible()) window.show();
    window.focus();
  }
}

export function showMainWindow(): void {
  if (!hiddenForGame) return;
  restoreWindow();
}

export function createWindow(): BrowserWindow {
  const state = loadWindowState();

  win = new BrowserWindow({
    minWidth: 700,
    minHeight: 400,
    width: state.width,
    height: state.height,
    ...(state.x !== undefined ? { x: state.x } : {}),
    ...(state.y !== undefined ? { y: state.y } : {}),
    title: "CTW Launcher",
    frame: false,               // <--- Убирает рамку Windows
    titleBarStyle: "hidden",    // <--- Скрывает стандартный заголовок
    autoHideMenuBar: true,
    icon: join(__dirname, "../../renderer/icon.ico"),
    webPreferences: {
      preload: join(__dirname, "../../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      devTools: !app.isPackaged,
    },
  });

  // Крестик не убивает приложение: лаунчер уходит в трей,
  // чтобы после выхода из игры вернуть окно и не терять процесс.
  win.on("close", (event) => {
    if (isQuitting()) return;

    const closeToTray = configService.getAll().closeToTray !== false;
    if (!closeToTray) {
      // Пользователь выбрал «закрывать полностью» — выходим по-настоящему.
      setQuitting(true);
      app.quit();
      return;
    }

    event.preventDefault();
    win?.hide();
    console.log("[CTW] окно свёрнуто в трей");
    showTrayHint();
  });

  win.on("closed", () => {
    win = null;
  });

  trackWindowState(win);

  if (state.maximized) {
    win.maximize();
  }

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
    win.webContents.openDevTools();
  } else {
    win.loadURL("app://ctw/index.html");
  }

  return win;
}
