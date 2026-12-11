import { app } from "electron";
import fs from "fs/promises";
import path from "path";

const JAR_NAME = "ctwsession.jar";

function bundledJarPath(): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "mods", JAR_NAME);
  }

  return path.join(app.getAppPath(), "resources", JAR_NAME);
}



export async function ensureSessionMod(mcDir: string): Promise<void> {
  const source = bundledJarPath();
  const modsDir = path.join(mcDir, "mods");
  const target = path.join(modsDir, JAR_NAME);

  let sourceStat: Awaited<ReturnType<typeof fs.stat>>;
  try {
    sourceStat = await fs.stat(source);
  } catch {
    console.warn("[CTW] мод сессии не найден в сборке лаунчера:", source);
    return;
  }

  try {
    const targetStat = await fs.stat(target);
    if (targetStat.size === sourceStat.size) return;
  } catch {
  }

  await fs.mkdir(modsDir, { recursive: true });
  await fs.copyFile(source, target);
  console.log("[CTW] мод сессии обновлён:", target);
}
