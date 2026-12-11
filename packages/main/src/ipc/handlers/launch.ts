import { ipcMain } from "electron";
import { CHANNELS } from "@jenison/shared";
import mcLaunch, {
  canStopMinecraft,
  stopMinecraft,
} from "../../minecraft/launch";
import { setSession, hasSession } from "../../services/sessionService";

export function registerLaunchHandlers(): void {
  // Renderer сообщает о входе. Ник берётся только отсюда — main его не меняет.
  ipcMain.handle(
    CHANNELS.setAuthStatus,
    (_event, isAuth: boolean, token: string, username: string) => {
      setSession(isAuth ? { token, username } : null);
    }
  );

  ipcMain.handle(CHANNELS.runMinecraft, async () => {
    if (!hasSession()) {
      throw new Error("Доступ запрещён. Войди в аккаунт на сайте CTW.");
    }

    await mcLaunch();
  });

  ipcMain.handle(CHANNELS.stopMinecraft, () => {
    return stopMinecraft();
  });

  ipcMain.handle(CHANNELS.canStopMinecraft, () => {
    return canStopMinecraft();
  });
}
