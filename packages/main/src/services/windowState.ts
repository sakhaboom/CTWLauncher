import { app, screen, type BrowserWindow } from "electron";
import fs from "fs";
import path from "path";
import { CHANNELS } from "@jenison/shared";

export interface WindowState {
  width: number;
  height: number;
  x?: number;
  y?: number;
  maximized: boolean;
}

const DEFAULTS: WindowState = { width: 1000, height: 650, maximized: false };

function statePath(): string {
  return path.join(app.getPath("userData"), "window-state.json");
}

/**
 * Размер и позиция окна запоминаются между запусками.
 * Если сохранённые координаты ушли за пределы экрана — окно центрируется.
 */
export function loadWindowState(): WindowState {
  try {
    const raw = JSON.parse(fs.readFileSync(statePath(), "utf-8")) as Partial<WindowState>;
    const width = Math.max(700, Math.min(Number(raw.width) || DEFAULTS.width, 3840));
    const height = Math.max(400, Math.min(Number(raw.height) || DEFAULTS.height, 2160));

    const area = screen.getDisplayMatching({
      x: Number(raw.x) || 0,
      y: Number(raw.y) || 0,
      width,
      height,
    }).workArea;

    const fitsX =
      typeof raw.x === "number" && raw.x >= area.x - 20 && raw.x + width <= area.x + area.width + 20;
    const fitsY =
      typeof raw.y === "number" && raw.y >= area.y - 20 && raw.y + height <= area.y + area.height + 20;

    return {
      width: Math.min(width, area.width),
      height: Math.min(height, area.height),
      x: fitsX ? (raw.x as number) : undefined,
      y: fitsY ? (raw.y as number) : undefined,
      maximized: raw.maximized === true,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

function sendMaximized(window: BrowserWindow, maximized: boolean): void {
  if (window.isDestroyed() || window.webContents.isDestroyed()) return;
  window.webContents.send(CHANNELS.windowMaximized, maximized);
}

/** Пишет состояние на resize/move/maximize и перед закрытием. */
export function trackWindowState(window: BrowserWindow): void {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const persist = () => {
    if (window.isDestroyed()) return;
    const maximized = window.isMaximized();
    const bounds = maximized ? window.getNormalBounds() : window.getBounds();

    const state: WindowState = {
      width: bounds.width,
      height: bounds.height,
      x: bounds.x,
      y: bounds.y,
      maximized,
    };

    try {
      fs.writeFileSync(statePath(), JSON.stringify(state), "utf-8");
    } catch (error) {
      console.warn("[CTW] не удалось сохранить размер окна:", error);
    }
  };

  const schedule = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(persist, 400);
  };

  window.on("resize", schedule);
  window.on("move", schedule);
  window.on("maximize", () => {
    persist();
    sendMaximized(window, true);
  });
  window.on("unmaximize", () => {
    persist();
    sendMaximized(window, false);
  });
  window.on("close", () => {
    if (timer) clearTimeout(timer);
    persist();
  });

  sendMaximized(window, window.isMaximized());
}
