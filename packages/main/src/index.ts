import "./electronGuard";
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
import { applyAppIdentity } from "./appIdentity";
import mcLaunch from "./minecraft/launch";

// The cinematic intro plays its own short soundtrack immediately on launch.
// Electron allows that for our local app:// media when the policy is set
// before app.whenReady().
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

applyAppIdentity();

registerAppScheme();



const singleInstance = app.requestSingleInstanceLock();

if (!singleInstance) {
  app.quit();
} else {
  app.on("second-instance", () => {
    restoreWindow();
  });

  app.whenReady().then(() => {
    
    
    serveAppProtocol();

    createWindow();
    createTray();
    setTrayLaunchHandler(() => {
      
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
