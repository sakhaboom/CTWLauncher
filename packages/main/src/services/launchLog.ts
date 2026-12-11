import { app } from "electron";
import fs from "fs";
import path from "path";
import type { LastLaunch } from "@jenison/shared";

export interface LaunchLogEntry {
  at: string;
  java: string;
  mcVersion: string;
  loader: string;
  loaderVersion?: string;
  nickname: string;
  ramMb: number;
  disableDownload: boolean;
  extraJvmArgs: string[];
  resolution: { width: number; height: number; fullscreen: boolean };
}



export function launchLogPath(): string {
  return path.join(app.getPath("userData"), "last-launch.json");
}


export function readLaunchLog(): LastLaunch | null {
  try {
    return JSON.parse(fs.readFileSync(launchLogPath(), "utf-8")) as LastLaunch;
  } catch {
    return null;
  }
}

export function writeLaunchLog(entry: LaunchLogEntry): void {
  try {
    const target = path.join(app.getPath("userData"), "last-launch.json");
    fs.writeFileSync(target, JSON.stringify(entry, null, 2), "utf-8");
  } catch (error) {
    console.warn("[CTW] не удалось записать last-launch.json:", error);
  }
}
