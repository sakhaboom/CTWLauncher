import { app, ipcMain, shell } from "electron";
import fs from "fs";
import fsp from "fs/promises";
import os from "os";
import path from "path";
import { CHANNELS } from "@jenison/shared";
import type { LogBundle } from "@jenison/shared";
import { mcPath } from "../../services/paths";

interface ArchiveLike {
  pipe(destination: NodeJS.WritableStream): void;
  file(source: string, data: { name: string }): void;
  append(data: string | Buffer, options: { name: string }): void;
  finalize(): Promise<void>;
  on(event: string, listener: (error: Error) => void): void;
}

type ArchiverFactory = (
  format: string,
  options?: { zlib?: { level?: number } }
) => ArchiveLike;

// Типы @types/archiver не дают call signature, поэтому берём фабрику напрямую.
const createArchive = require("archiver") as unknown as ArchiverFactory;

async function exists(target: string): Promise<boolean> {
  try {
    await fsp.access(target);
    return true;
  } catch {
    return false;
  }
}

async function recentFiles(dir: string, extension: string, limit: number): Promise<string[]> {
  try {
    const entries = await fsp.readdir(dir, { withFileTypes: true });
    const files = await Promise.all(
      entries
        .filter((entry) => entry.isFile() && entry.name.endsWith(extension))
        .map(async (entry) => {
          const full = path.join(dir, entry.name);
          const stat = await fsp.stat(full);
          return { full, mtime: stat.mtimeMs };
        })
    );

    return files
      .sort((a, b) => b.mtime - a.mtime)
      .slice(0, limit)
      .map((file) => file.full);
  } catch {
    return [];
  }
}

function systemInfo(): string {
  const cpus = os.cpus();
  return [
    "CTW Launcher — диагностика",
    `Собрано: ${new Date().toISOString()}`,
    "",
    `Лаунчер: ${app.getVersion()}`,
    `Electron: ${process.versions.electron}`,
    `Node: ${process.versions.node}`,
    `Chromium: ${process.versions.chrome}`,
    `ОС: ${os.platform()} ${os.release()} (${os.arch()})`,
    `Процессор: ${cpus[0]?.model ?? "н/д"} × ${cpus.length}`,
    `Память: ${Math.round(os.totalmem() / 1024 / 1024 / 1024)} ГБ`,
  ].join("\n");
}

/**
 * Собирает zip с логами игры, конфигами и системной информацией.
 * Токен сессии и ключи сюда НЕ попадают.
 */
export async function collectLogs(): Promise<LogBundle> {
  const userData = app.getPath("userData");
  const gameDir = path.join(userData, mcPath);
  const outDir = path.join(userData, "log-bundles");

  await fsp.mkdir(outDir, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const outPath = path.join(outDir, `ctw-logs-${stamp}.zip`);

  const archive = createArchive("zip", { zlib: { level: 9 } });
  const output = fs.createWriteStream(outPath);
  const flushed = new Promise<void>((resolve, reject) => {
    output.on("close", () => resolve());
    output.on("error", reject);
    archive.on("error", reject);
  });

  archive.pipe(output);
  let files = 0;

  const add = (source: string, name: string) => {
    archive.file(source, { name });
    files += 1;
  };

  const latestLog = path.join(gameDir, "logs", "latest.log");
  if (await exists(latestLog)) add(latestLog, "logs/latest.log");

  for (const file of await recentFiles(path.join(gameDir, "logs"), ".log", 5)) {
    if (path.basename(file) === "latest.log") continue;
    add(file, `logs/${path.basename(file)}`);
  }

  for (const file of await recentFiles(path.join(gameDir, "crash-reports"), ".txt", 5)) {
    add(file, `crash-reports/${path.basename(file)}`);
  }

  const configPath = path.join(userData, "config.json");
  if (await exists(configPath)) add(configPath, "config.json");

  const profilePath = path.join(userData, "profile.json");
  if (await exists(profilePath)) add(profilePath, "profile.json");

  try {
    const mods = (await fsp.readdir(path.join(gameDir, "mods"))).sort();
    archive.append(mods.join("\n"), { name: "mods.txt" });
    files += 1;
  } catch {
    // папки модов может не быть — не критично
  }

  archive.append(systemInfo(), { name: "system.txt" });
  files += 1;

  await archive.finalize();
  await flushed;

  const stat = await fsp.stat(outPath);
  return { path: outPath, files, bytes: stat.size };
}

export function registerLogHandlers(): void {
  ipcMain.handle(CHANNELS.collectLogs, async (): Promise<LogBundle> => {
    const bundle = await collectLogs();
    shell.showItemInFolder(bundle.path);
    return bundle;
  });
}
