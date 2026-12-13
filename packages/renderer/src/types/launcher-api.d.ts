import type { LauncherAPI } from "@ctw/shared";

declare global {
  interface Window {
    launcherAPI: LauncherAPI;
  }
}

export {};
