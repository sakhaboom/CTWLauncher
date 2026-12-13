import * as fs from "node:fs";

export const USER_DATA_DIR = "CTW-Launcher";
export const LEGACY_USER_DATA_DIR = "custom-minecraft-launcher";

/**
 * Переносит данные старой версии лаунчера в новый каталог.
 * Если переименовать не получается (старый процесс держит файлы),
 * данные копируются. Возвращает true, если что-то перенесено.
 */
export function migrateLegacyUserData(target: string, legacy: string): boolean {
  if (fs.existsSync(target) || !fs.existsSync(legacy)) return false;

  try {
    fs.renameSync(legacy, target);
    return true;
  } catch {
    // старый лаунчер может держать файлы открытыми — копируем
  }

  try {
    fs.cpSync(legacy, target, { recursive: true });
    return true;
  } catch {
    return false;
  }
}
