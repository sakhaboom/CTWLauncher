/**
 * Скриншот-стенд лаунчера. Запускает собранный renderer по app://ctw
 * с моком window.launcherAPI и снимает указанный экран.
 *
 *   $env:SHOT = "home"   # login | onboarding | home | mods | settings | install
 *   electron.exe tools/shot
 *
 * Результат: tools/shot/out/<screen>.png
 */
const { app, BrowserWindow } = require("electron");
const path = require("path");
const fs = require("fs");

const protocolModule = require(path.resolve(__dirname, "..", "..", "dist", "main", "window", "appProtocol.js"));

protocolModule.registerAppScheme();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SCREEN = process.env.SHOT || "home";
const OUT_DIR = path.join(__dirname, "out");

const AUTH =
  'localStorage.setItem("ctw_auth_token","demo"); localStorage.setItem("ctw_username","Drots"); localStorage.setItem("ctw_session_exp", String(Math.floor(Date.now()/1000)+43200));';

const SCENARIOS = {
  login: {
    setup: `localStorage.clear(); location.reload();`,
    hash: null,
    settle: 1800,
  },
  onboarding: {
    setup: `${AUTH} localStorage.removeItem("ctw_onboarding_done"); location.reload();`,
    hash: null,
    settle: 1600,
  },
  home: {
    setup: `${AUTH} localStorage.setItem("ctw_onboarding_done","1"); location.reload();`,
    hash: null,
    settle: 2600,
  },
  mods: {
    setup: `${AUTH} localStorage.setItem("ctw_onboarding_done","1"); location.reload();`,
    hash: "#/mods",
    settle: 2400,
  },
  settings: {
    setup: `${AUTH} localStorage.setItem("ctw_onboarding_done","1"); location.reload();`,
    hash: "#/settings",
    settle: 2600,
  },
  install: {
    setup: `${AUTH} localStorage.setItem("ctw_onboarding_done","1"); location.reload();`,
    hash: null,
    settle: 2200,
    after: `window.__emitDownload({ active: true, title: "Скачивание модов", loadedBytes: 212*1024*1024, totalBytes: 647*1024*1024, completedItems: 43, totalItems: 83 })`,
    afterSettle: 1200,
  },
};

app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  protocolModule.serveAppProtocol();

  const win = new BrowserWindow({
    width: 1000,
    height: 650,
    frame: false,
    show: true,
    backgroundColor: "#08090c",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: false,
      nodeIntegration: false,
    },
  });

  win.webContents.on("console-message", (_event, level, message) => {
    if (level >= 2) console.log("console:", String(message).slice(0, 160));
  });

  await win.loadURL("app://ctw/index.html");
  await sleep(500);

  const scenario = SCENARIOS[SCREEN] ?? SCENARIOS.home;
  await win.webContents.executeJavaScript(scenario.setup);
  await sleep(scenario.settle);

  if (scenario.hash) {
    await win.webContents.executeJavaScript(`location.hash = "${scenario.hash}";`);
    await sleep(1200);
  }

  if (scenario.after) {
    await win.webContents.executeJavaScript(scenario.after);
    await sleep(scenario.afterSettle ?? 800);
  }

  // SHOT_SCROLL=<px> — прокрутить страницу настроек/модов перед снимком.
  if (process.env.SHOT_SCROLL) {
    const offset = Number(process.env.SHOT_SCROLL);
    if (Number.isFinite(offset) && offset > 0) {
      await win.webContents.executeJavaScript(
        `(() => { const page = document.querySelector(".launcher-page"); if (page) page.scrollTop = ${offset}; })()`
      );
      await sleep(500);
    }
  }

  let image = await win.capturePage();
  let attempts = 0;
  while (image.isEmpty() && attempts < 8) {
    attempts += 1;
    win.show();
    win.focus();
    await sleep(350);
    image = await win.capturePage();
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const target = path.join(OUT_DIR, `${SCREEN}.png`);
  fs.writeFileSync(target, image.toPNG());
  console.log("saved", target, image.toPNG().length);

  // Необязательная проверка поведения: SHOT_ASSERT=esc — Esc возвращает на главную.
  // Выполняется ПОСЛЕ скриншота, чтобы не портить кадр.
  if (process.env.SHOT_ASSERT === "esc") {
    const before = await win.webContents.executeJavaScript("location.hash");
    win.webContents.sendInputEvent({ type: "keyDown", keyCode: "Escape" });
    win.webContents.sendInputEvent({ type: "keyUp", keyCode: "Escape" });
    await sleep(400);
    const after = await win.webContents.executeJavaScript("location.hash");
    console.log(`ASSERT esc: before=${before || "#/"} after=${after || "#/"}`);
  }

  app.exit(0);
});
