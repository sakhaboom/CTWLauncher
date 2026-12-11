import { app, ipcMain } from "electron";
import fs from "fs/promises";
import path from "path";
import { request } from "undici";
import { CHANNELS } from "@jenison/shared";
import type { PackFile, PackInfo, PackFileState, DiskSpace } from "@jenison/shared";
import launcherProperties from "../../config/launcherProperties";
import { mcPath } from "../../services/paths";
import { syncModFiles } from "../../minecraft/syncMods";
import { notifyTray } from "../../services/trayService";
import configService from "../../services/configService";
import Status from "../../services/statusService";

interface ManifestEntry {
  sha1: string;
  size: number;
}

function apiUrl(suffix: string): string {
  return `${launcherProperties.url.replace(/\/$/, "")}${suffix}`;
}

async function localState(filePath: string, expected: number): Promise<[number | null, PackFileState]> {
  try {
    const stat = await fs.stat(filePath);
    if (!stat.isFile()) return [null, "missing"];
    return [stat.size, stat.size === expected ? "ok" : "stale"];
  } catch {
    return [null, "missing"];
  }
}

/**
 * Список файлов сборки из манифеста + их состояние на диске.
 * Читаем манифест в main-процессе: так нет CORS и не нужен интернет в рендерере.
 */
export function registerPackHandlers(): void {
  ipcMain.handle(CHANNELS.getPackInfo, async (): Promise<PackInfo> => {
    const modsDir = path.join(app.getPath("userData"), mcPath, "mods");
    let manifest: Record<string, ManifestEntry> = {};
    let online = true;

    try {
      const response = await request(apiUrl("/v1/manifest"), {
        signal: AbortSignal.timeout(12_000),
      });

      if (response.statusCode >= 200 && response.statusCode < 300) {
        const body = (await response.body.json()) as { files?: Record<string, ManifestEntry> };
        manifest = body.files ?? {};
      } else {
        online = false;
        await response.body.dump();
      }
    } catch {
      online = false;
    }

    const files: PackFile[] = [];

    for (const [key, entry] of Object.entries(manifest)) {
      if (!key.startsWith("mods/") || !entry || typeof entry.size !== "number") continue;

      const name = key.slice("mods/".length);
      const [localSize, state] = await localState(path.join(modsDir, name), entry.size);

      files.push({ path: key, name, size: entry.size, localSize, state });
    }

    files.sort((a, b) => a.name.localeCompare(b.name));

    return {
      online,
      files,
      totalBytes: files.reduce((sum, file) => sum + file.size, 0),
      installed: files.filter((file) => file.state === "ok").length,
    };
  });

  // Докачивает недостающие/устаревшие моды по манифесту.
  // Логика та же, что перед запуском игры: сверка по sha1 и размеру.
  ipcMain.handle(CHANNELS.syncPack, async () => {
    // Не трогаем mods/, пока идёт установка или запущена игра.
    if (Status.getStatus()) {
      throw new Error("Лаунчер занят: дождись окончания установки или закрой игру.");
    }

    const gameDir = path.join(app.getPath("userData"), mcPath);
    await syncModFiles(gameDir);
    configService.addEntries([{ name: "lastSync", value: Date.now() }]);
    notifyTray("Сборка обновлена", "Недостающие файлы докачаны — можно запускать игру.");
  });

  ipcMain.handle(CHANNELS.getDiskSpace, async (): Promise<DiskSpace | null> => {
    try {
      const stats = await fs.statfs(app.getPath("userData"));
      return {
        free: stats.bavail * stats.bsize,
        total: stats.blocks * stats.bsize,
      };
    } catch {
      return null;
    }
  });
}
