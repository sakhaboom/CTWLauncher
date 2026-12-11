const { launch, LaunchPrecheck } = require("@xmcl/core");
const { createHash } = require("crypto");

const gamePath = "C:\\Users\\drots\\Desktop\\1\\test-client\\.minecraft";
const version = "1.20.1-forge-47.4.22";
const javaPath = "C:\\Users\\drots\\AppData\\Roaming\\.tlauncher\\legacy\\Minecraft\\jre\\x64\\bin\\java.exe";
const nickname = "Dev";

function offlinePlayerId(name) {
  const hash = createHash("md5").update(`OfflinePlayer:${name}`, "utf8").digest();
  hash[6] = (hash[6] & 0x0f) | 0x30;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

(async () => {
  console.log("[test-client] launching", version, "from", gamePath);
  const proc = await launch({
    gamePath,
    javaPath,
    version,
    prechecks: [LaunchPrecheck.checkVersion, LaunchPrecheck.checkNatives],
    gameProfile: { name: nickname, id: offlinePlayerId(nickname) },
    minMemory: 2048,
    maxMemory: 6144,
    resolution: { width: 1280, height: 720, fullscreen: false },
    extraMCArgs: ["--quickPlaySingleplayer", "New World"],
  });

  proc.stdout.on("data", (d) => process.stdout.write(d));
  proc.stderr.on("data", (d) => process.stderr.write(d));
  proc.on("exit", (code) => {
    console.log("[test-client] game exited with", code);
    process.exit(code ?? 0);
  });
})().catch((error) => {
  console.error("[test-client] launch failed:", error);
  process.exit(1);
});





