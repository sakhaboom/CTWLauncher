import { app, Menu, Tray, nativeImage } from "electron";
import path from "path";
import { getMainWindow, restoreWindow } from "../window/createWindow";
import { openLauncherDir } from "./paths";
import { setQuitting } from "./appState";

let tray: Tray | null = null;
let launchHandler: (() => void) | null = null;

export function setTrayLaunchHandler(handler: () => void): void {
  launchHandler = handler;
}

export function hasTray(): boolean {
  return tray !== null;
}

/**
 * Иконка в трее: лаунчер можно свернуть и вернуть, игра при этом не страдает.
 * Закрытие окна сворачивает приложение сюда, полный выход — через меню.
 */
export function createTray(): void {
  if (tray) return;

  const iconPath = path.join(app.getAppPath(), "dist/renderer/icon.ico");
  const image = nativeImage.createFromPath(iconPath);
  if (image.isEmpty()) {
    console.warn("[CTW] иконка трея не найдена:", iconPath);
  }

  tray = new Tray(image);
  tray.setToolTip("CTW Launcher");

  const menu = Menu.buildFromTemplate([
    {
      label: "Запустить игру",
      click: () => launchHandler?.(),
    },
    {
      label: "Открыть лаунчер",
      click: () => restoreWindow(),
    },
    { type: "separator" },
    {
      label: "Папка лаунчера",
      click: () => {
        void openLauncherDir();
      },
    },
    { type: "separator" },
    {
      label: "Выход",
      click: () => {
        setQuitting(true);
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(menu);
  tray.on("click", () => restoreWindow());
  tray.on("double-click", () => restoreWindow());
}

export function updateTrayGameStatus(running: boolean): void {
  if (!tray) return;
  tray.setToolTip(running ? "CTW Launcher — игра запущена" : "CTW Launcher");
}

let hintShown = false;

/** Короткое уведомление в трее (Windows balloon / toast). */
export function notifyTray(title: string, content: string): void {
  if (!tray) return;
  try {
    tray.displayBalloon({ title, content, iconType: "info" });
  } catch (error) {
    console.warn("[CTW] не удалось показать уведомление трея:", error);
  }
}

/** Один раз подсказываем, что лаунчер свёрнут в трей. */
export function showTrayHint(): void {
  if (!tray || hintShown) return;
  hintShown = true;
  try {
    tray.displayBalloon({
      title: "CTW Launcher",
      content: "Свёрнут в трей. Выход из лаунчера — в меню значка.",
      iconType: "info",
    });
  } catch (error) {
    console.warn("[CTW] не удалось показать подсказку трея:", error);
  }
}

export function destroyTray(): void {
  tray?.destroy();
  tray = null;
}
