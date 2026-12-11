export type McCore = "vanilla" | "fabric" | "forge" | "quilt" | "neoforge";

const launcherProperties = {
  // Основной источник профиля и манифеста — сайт CTW (админка → Сборка).
  url: "https://ctwserver.webhm.pro/api/pack",
  // Запасной источник: локальная админка или старый сервер раздачи.
  fallbackUrl: "http://localhost:8080/minecraft/api",
  // Откуда качать сами файлы сборки (статика сайта / старый API файлов).
  filesBase: "https://ctwserver.webhm.pro/downloads/pack",
  fallbackFilesBase: "http://localhost:8080/minecraft/api/v1/files",
};

export default launcherProperties;
