import { registerConfigHandlers } from "./handlers/config";
import { registerLaunchHandlers } from "./handlers/launch";
import { registerDownloadHandlers } from "./handlers/download";
import { registerFilesystemHandlers } from "./handlers/filesystem";
import { registerUpdateHandlers } from "./handlers/updates";
import { registerWindowHandlers } from "./handlers/window";
import { registerPackHandlers } from "./handlers/pack";
import { registerLogHandlers } from "./handlers/logs";
import { registerDiagnosticsHandlers } from "./handlers/diagnostics";

export function registerIpcHandlers(): void {
  registerConfigHandlers();
  registerLaunchHandlers();
  registerWindowHandlers();
  registerPackHandlers();
  registerLogHandlers();
  registerDiagnosticsHandlers();
  registerDownloadHandlers();
  registerFilesystemHandlers();
  registerUpdateHandlers();
}
