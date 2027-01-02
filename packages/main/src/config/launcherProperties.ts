export type McCore = "vanilla" | "fabric" | "forge" | "quilt" | "neoforge";

const launcherProperties = {
  
  url: "https://ctwmc.shop/api/pack",
  
  fallbackUrl: "http://localhost:8080/minecraft/api",
  
  filesBase: "https://ctwmc.shop/downloads/pack",
  fallbackFilesBase: "http://localhost:8080/minecraft/api/v1/files",
};

export default launcherProperties;
