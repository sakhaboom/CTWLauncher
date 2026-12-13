import { app } from "electron";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  LEGACY_USER_DATA_DIR,
  LOCAL_DATA_DIR,
  USER_DATA_DIR,
  moveDataDirectory,
} from "./services/userDataMigration";

export const APP_NAME = "CTW Launcher";
export const APP_USER_MODEL_ID = "ru.ctw.launcher";

function isWritableDirectory(dir: string): boolean {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const probe = path.join(dir, ".ctw-write-test");
    fs.writeFileSync(probe, "ok");
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

/**
 * Куда складывать данные игры.
 * В установленной версии — папка `data` рядом с лаунчером (тот диск, который выбрали
 * при установке). Если писать туда нельзя (например, Program Files) — %APPDATA%.
 * В dev-режиме всегда %APPDATA%, чтобы не мусорить в node_modules.
 */
export function resolveUserDataDir(): string {
  const override = process.env.CTW_USER_DATA_DIR;
  if (override && override.trim() !== "") {
    return path.resolve(override);
  }

  if (app.isPackaged) {
    const localDir = path.join(path.dirname(app.getPath("exe")), LOCAL_DATA_DIR);
    if (isWritableDirectory(localDir)) {
      return localDir;
    }
  }

  return path.join(app.getPath("appData"), USER_DATA_DIR);
}

export function applyAppIdentity(): void {
  app.setName(APP_NAME);

  const appData = app.getPath("appData");
  const userData = resolveUserDataDir();
  const roaming = path.join(appData, USER_DATA_DIR);
  const legacy = path.join(appData, LEGACY_USER_DATA_DIR);

  if (process.env.CTW_SKIP_MIGRATION !== "1") {
    // Переносим данные прошлых версий: сначала текущий %APPDATA%\CTW-Launcher,
    // затем старый custom-minecraft-launcher.
    for (const source of [roaming, legacy]) {
      if (path.resolve(source) === path.resolve(userData)) continue;
      if (!fs.existsSync(source)) continue;
      if (moveDataDirectory(source, userData)) {
        console.log(`[identity] данные перенесены в ${userData} (из ${source})`);
        break;
      }
    }
  }

  try {
    fs.mkdirSync(userData, { recursive: true });
  } catch {
    // каталог создастся при первом обращении
  }

  app.setPath("userData", userData);

  if (process.platform === "win32") {
    app.setAppUserModelId(APP_USER_MODEL_ID);
  }
}
