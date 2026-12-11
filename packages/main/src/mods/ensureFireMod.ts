import { app } from "electron";
import fs from "fs/promises";
import path from "path";

const JARS = ["ctw_fire.jar", "veil.jar"];

function bundledJarPath(jar: string): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "mods", jar);
  }

  return path.join(app.getAppPath(), "resources", jar);
}

async function exists(target: string): Promise<boolean> {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

/**
 * Включает/выключает jar переименованием в *.jar.disabled.
 * Forge игнорирует такие файлы, а обратное включение ничего не скачивает.
 */
async function setJarEnabled(modsDir: string, jar: string, enabled: boolean): Promise<void> {
  const active = path.join(modsDir, jar);
  const disabled = `${active}.disabled`;

  if (enabled) {
    if (await exists(disabled)) {
      await fs.rename(disabled, active);
      console.log("[CTW] мод включён:", jar);
    }
    return;
  }

  if (await exists(active)) {
    await fs.rename(active, disabled);
    console.log("[CTW] мод выключен:", jar);
  }
}

/**
 * Отдельный мод огня (CTW Fire) и его библиотека Veil.
 * Едут внутри лаунчера и копируются в mods/, чтобы игрок не ставил их руками.
 * Отключаются одним переключателем в настройках лаунчера.
 */
export async function ensureFireMod(mcDir: string, enabled: boolean): Promise<void> {
  const modsDir = path.join(mcDir, "mods");
  await fs.mkdir(modsDir, { recursive: true });

  if (!enabled) {
    // Аварийный выключатель: переименовываем оба jar, чтобы Forge их не видел.
    for (const jar of JARS) {
      await setJarEnabled(modsDir, jar, false);
    }
    return;
  }

  for (const jar of JARS) {
    await setJarEnabled(modsDir, jar, true);

    const source = bundledJarPath(jar);
    const target = path.join(modsDir, jar);

    let sourceStat: Awaited<ReturnType<typeof fs.stat>>;
    try {
      sourceStat = await fs.stat(source);
    } catch {
      // В dev-режиме jar может отсутствовать: значит мод уже лежит в mods/.
      continue;
    }

    try {
      const targetStat = await fs.stat(target);
      if (targetStat.size === sourceStat.size) continue;
    } catch {
      // файла ещё нет — скопируем
    }

    await fs.copyFile(source, target);
    console.log("[CTW] мод обновлён:", target);
  }

  await ensureVeilPack(mcDir);
}

/**
 * Veil рисует свет только когда включён его ресурспак veil:deferred.
 * Добавляем его в options.txt, не трогая остальные настройки.
 */
async function ensureVeilPack(mcDir: string): Promise<void> {
  const optionsPath = path.join(mcDir, "options.txt");
  let text: string;
  try {
    text = await fs.readFile(optionsPath, "utf8");
  } catch {
    return;
  }

  const lines = text.split(/\r?\n/);
  const index = lines.findIndex((line) => line.startsWith("resourcePacks:"));
  let changed = false;

  if (index === -1) {
    // Строки нет — создаём с ванильным паком и Veil.
    lines.push('resourcePacks:["vanilla","veil:deferred"]');
    changed = true;
  } else {
    const raw = lines[index].slice("resourcePacks:".length).trim();
    try {
      const packs = JSON.parse(raw);
      if (Array.isArray(packs) && !packs.includes("veil:deferred")) {
        packs.push("veil:deferred");
        lines[index] = `resourcePacks:${JSON.stringify(packs)}`;
        changed = true;
      }
    } catch {
      // некорректный JSON — оставляем строку как есть
    }
  }

  if (changed) {
    await fs.writeFile(optionsPath, lines.join("\n"), "utf8");
    console.log("[CTW] включён ресурспак Veil deferred");
  }
}
