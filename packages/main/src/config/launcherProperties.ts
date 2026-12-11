export type McCore = "vanilla" | "fabric" | "forge" | "quilt" | "neoforge";

const launcherProperties = {
  
  url: "https://ctwserver.webhm.pro/api/pack",
  
  fallbackUrl: "http://localhost:8080/minecraft/api",
  
  filesBase: "https://ctwserver.webhm.pro/downloads/pack",
  fallbackFilesBase: "http://localhost:8080/minecraft/api/v1/files",
};

export default launcherProperties;
