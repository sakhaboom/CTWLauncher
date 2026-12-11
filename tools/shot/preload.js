function noopList() {
  return () => {};
}

const downloadSubs = new Set();

window.launcherAPI = {
  getConfigs: async () => ({
    nickname: "Drots",
    ram: 12288,
    closeToTray: true,
    fireMod: true,
    lastSync: Date.now() - 3 * 3600 * 1000,
  }),
  getMemSize: async () => 16384,
  getStatus: async () => false,
  canStopMinecraft: async () => false,
  onMinecraft: noopList,
  onDownloadStatus: (cb) => {
    downloadSubs.add(cb);
    return () => downloadSubs.delete(cb);
  },
  onError: noopList,
  onUpdate: noopList,
  onWindowMaximized: noopList,
  getLauncherInfo: async () => ({
    appVersion: "1.7.0",
    mcVersion: "1.20.1",
    loader: "forge",
    loaderVersion: "47.4.22",
    servers: [{ ip: "ctw.mclan.ru", lable: "CTW - CreateTheWorld #1" }],
  }),
  getPackInfo: async () => {
    const names = [
      "create-1.20.1-0.6.jar",
      "geckolib-forge-1.20.1.jar",
      "Immersive Vehicles-1.20.1.jar",
      "modernfix-forge-5.27.88.jar",
      "embeddium-0.3.31.jar",
      "xaerominimap-forge-1.20.1.jar",
      "MTS Official Pack-1.20.1.jar",
      "superbwarfare-0.8.9-forge.jar",
      "tacz-1.20.1-1.1.8.jar",
      "voicechat-forge-1.20.1.jar",
    ];
    const files = Array.from({ length: 83 }, (_, index) => {
      const base = names[index % names.length];
      const name =
        index < names.length
          ? base
          : base.replace(/\.jar$/, "") + "-" + (index - names.length + 2) + ".jar";
      const state = index % 7 === 3 ? "missing" : index % 11 === 5 ? "stale" : "ok";
      const size = 1024 * 1024 * (2 + (index % 40));
      return {
        path: `mods/${name}`,
        name,
        size,
        localSize: state === "missing" ? null : size,
        state,
      };
    }).sort((a, b) => a.name.localeCompare(b.name));

    return {
      online: true,
      files,
      totalBytes: files.reduce((sum, file) => sum + file.size, 0),
      installed: files.filter((file) => file.state === "ok").length,
    };
  },
  getDiskSpace: async () => ({ free: 214748364800, total: 512110190592 }),
  syncPack: async () => {},
  collectLogs: async () => ({ path: "", files: 0, bytes: 0 }),
  getLastLaunch: async () => ({
    at: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    java: "C:\\Program Files\\Java\\jdk-17\\bin\\java.exe",
    mcVersion: "1.20.1",
    loader: "forge",
    loaderVersion: "47.4.22",
    nickname: "Drots",
    ramMb: 12288,
    disableDownload: false,
    extraJvmArgs: ["-Xmx12288M"],
    resolution: { width: 1280, height: 720, fullscreen: false },
  }),
  revealLastLaunch: async () => {},
  downloadUpdate: async () => {},
  installUpdate: async () => {},
  setAuthStatus: async () => {},
  minimizeWindow: async () => {},
  toggleMaximizeWindow: async () => {},
  closeWindow: async () => {},
  openModsDir: async () => {},
  addToConfigs: async () => {},
  openLauncherDir: async () => {},
  pickJavaPath: async () => null,
  checkForUpdates: async () => {},
  openGameDir: async () => {},
  openGameLogs: async () => {},
  downloadMinecraft: async () => {},
  stopMinecraft: async () => false,
};

window.__emitDownload = (status) => downloadSubs.forEach((cb) => cb(status));
