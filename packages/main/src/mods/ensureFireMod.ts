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



export async function ensureFireMod(mcDir: string, enabled: boolean): Promise<void> {
  const modsDir = path.join(mcDir, "mods");
  await fs.mkdir(modsDir, { recursive: true });

  if (!enabled) {
    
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
      
      continue;
    }

    try {
      const targetStat = await fs.stat(target);
      if (targetStat.size === sourceStat.size) continue;
    } catch {
    }

    await fs.copyFile(source, target);
    console.log("[CTW] мод обновлён:", target);
  }

  await ensureVeilPack(mcDir);
}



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
    
    lines.push('resourcePacks:["vanilla","veil:deferred","file/ctw-no-crosshair"]');
    changed = true;
  } else {
    const raw = lines[index].slice("resourcePacks:".length).trim();
    try {
      const packs = JSON.parse(raw);
      if (Array.isArray(packs)) {
        let added = false;
        for (const wanted of ["veil:deferred", "file/ctw-no-crosshair"]) {
          if (!packs.includes(wanted)) { packs.push(wanted); added = true; }
        }
        if (added) {
          lines[index] = `resourcePacks:${JSON.stringify(packs)}`;
          changed = true;
        }
      }
    } catch {
    }
  }

  if (changed) {
    await fs.writeFile(optionsPath, lines.join("\n"), "utf8");
    console.log("[CTW] включён ресурспак Veil deferred");
  }
}
