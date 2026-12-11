import { app, BrowserWindow } from "electron";
import { createWindow, restoreWindow } from "./window/createWindow";
import { registerAppScheme, serveAppProtocol } from "./window/appProtocol";
import { createLauncherDirectory } from "./services/paths";
import { setupAutoUpdater } from "./services/updaterService";
import { registerIpcHandlers } from "./ipc/registerHandlers";
import { sendError } from "./services/notifyService";
import { hasTray, createTray, setTrayLaunchHandler } from "./services/trayService";
import { setQuitting } from "./services/appState";
import { hasSession } from "./services/sessionService";
import mcLaunch from "./minecraft/launch";

// Свой протокол должен быть зарегистрирован до готовности приложения.
registerAppScheme();

// Второй экземпляр лаунчера не нужен: он либо показывает уже открытое окно,
// либо тихо выходит, чтобы не воевать за одну папку с игрой.
const singleInstance = app.requestSingleInstanceLock();

if (!singleInstance) {
  app.quit();
} else {
  app.on("second-instance", () => {
    restoreWindow();
  });

  app.whenReady().then(() => {
    // Интерфейс живёт на app:// — webSecurity включён, CSP задаём сами
    // в ответе протокола, вместо подмены заголовков «разрешить всё».
    serveAppProtocol();

    createWindow();
    createTray();
    setTrayLaunchHandler(() => {
      // Без сессии сайта не запускаем: показываем окно со входом.
      if (!hasSession()) {
        restoreWindow();
        return;
      }
      void mcLaunch();
    });
    setupAutoUpdater();
    registerIpcHandlers();

    try {
      createLauncherDirectory();
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      sendError(`Failed to create launcher directory: ${errorMessage}\n`);
    }
  });
}

app.on("before-quit", () => {
  setQuitting(true);
});

app.on("window-all-closed", () => {
  // Пока есть трей, приложение живёт фоном: окно можно вернуть в любой момент.
  if (process.platform !== "darwin" && !hasTray()) {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
    return;
  }
  restoreWindow();
});
