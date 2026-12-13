import * as fs from "node:fs";
import * as path from "node:path";

export const USER_DATA_DIR = "CTW-Launcher";
export const LEGACY_USER_DATA_DIR = "custom-minecraft-launcher";
export const LOCAL_DATA_DIR = "data";

function directoryHasEntries(dir: string): boolean {
  try {
    return fs.readdirSync(dir).length > 0;
  } catch {
    return false;
  }
}

/**
 * Переносит каталог данных. Сначала пробует rename (быстро, в пределах диска),
 * при переходе между дисками копирует и удаляет исходник.
 * Если целевой каталог уже непустой — ничего не делает.
 */
export function moveDataDirectory(source: string, target: string): boolean {
  if (!fs.existsSync(source)) return false;

  // Пустой целевой каталог (например, созданный проверкой на запись) убираем,
  // иначе rename на Windows не сможет заменить его каталогом.
  if (fs.existsSync(target) && !directoryHasEntries(target)) {
    try {
      fs.rmdirSync(target);
    } catch {
      // пусть попробует rename/copy ниже
    }
  }

  if (directoryHasEntries(target)) return false;

  try {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.renameSync(source, target);
    return true;
  } catch {
    // другой диск или занятые файлы — копируем
  }

  try {
    fs.cpSync(source, target, { recursive: true });
    try {
      fs.rmSync(source, { recursive: true, force: true });
    } catch {
      // исходник остался — не критично
    }
    return true;
  } catch {
    return false;
  }
}

/** Старое имя функции — оставлено для совместимости тестов и вызовов. */
export function migrateLegacyUserData(target: string, legacy: string): boolean {
  return moveDataDirectory(legacy, target);
}
