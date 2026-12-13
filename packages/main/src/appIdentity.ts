import { app } from "electron";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  LEGACY_USER_DATA_DIR,
  USER_DATA_DIR,
  migrateLegacyUserData,
} from "./services/userDataMigration";

export const APP_NAME = "CTW Launcher";
export const APP_USER_MODEL_ID = "ru.ctw.launcher";

export function applyAppIdentity(): void {
  app.setName(APP_NAME);

  const appData = app.getPath("appData");
  const userData = path.join(appData, USER_DATA_DIR);

  const migrated = migrateLegacyUserData(userData, path.join(appData, LEGACY_USER_DATA_DIR));
  if (migrated) {
    console.log(`[identity] данные перенесены в ${userData}`);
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
