import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

/**
 * Запуск dist/main/index.js обычным Node.js — частая ошибка после `npm run build`.
 * В таком процессе `electron` — это строка с путём к бинарю, а не API с `app`.
 * Перезапускаем себя под правильным Electron и не даём упасть с неочевидным
 * "Cannot read properties of undefined (reading 'getPath')".
 */
type ElectronModule = string | { app?: { getPath?: (name: string) => string } };

const electronModule = require("electron") as ElectronModule;
const isElectron =
  typeof electronModule !== "string" &&
  typeof electronModule?.app?.getPath === "function";

if (!isElectron) {
  console.error("[CTW] Это Electron-приложение: запускать его нужно через Electron, а не через node.");

  const electronBinary =
    typeof electronModule === "string" && existsSync(electronModule)
      ? electronModule
      : existsSync(process.execPath)
        ? process.execPath
        : "";
  const appRoot = path.resolve(__dirname, "../..");

  if (electronBinary && existsSync(appRoot)) {
    console.error(`[CTW] Перезапускаю через Electron: ${electronBinary}`);
    const env = { ...process.env };
    delete env.ELECTRON_RUN_AS_NODE;
    const result = spawnSync(electronBinary, [appRoot, ...process.argv.slice(2)], {
      stdio: "inherit",
      env,
    });
    if (result.error) console.error(`[CTW] Не удалось запустить Electron: ${result.error.message}`);
    process.exit(result.error ? 1 : result.status ?? 0);
  }

  console.error(
    "[CTW] Установи зависимости и запусти: npm start (окно лаунчера) или npm run dev (разработка)."
  );
  console.error(
    "[CTW] Не запускай `node dist/main/index.js`: это не HTTP-сервер, а точка входа Electron."
  );
  process.exit(1);
}
