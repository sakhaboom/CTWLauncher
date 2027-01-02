import { HashRouter, Routes, Route } from "react-router-dom";
import { useState, useEffect, type ReactNode } from "react";
import { Tooltip } from "@base-ui/react/tooltip";
import Home from "./pages/Home";
import Settings from "./pages/Settings";
import Mods from "./pages/Mods";
import Profile from "./pages/Profile";
import Support from "./pages/Support";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Onboarding from "./pages/Onboarding";
import TitleBar from "./components/TitleBar";
import { useRam } from "./hooks/useRam";
import SnowEffect from "./components/SnowEffect";
import CinematicIntro from "./components/CinematicIntro";
import UpdateExperience from "./components/UpdateExperience";

type IntroPhase = "playing" | "revealing" | "done";

function AppContent() {
  const [totalmem, setTotalmem] = useState<number>(0);
  const [configs, setConfigs] = useState<Record<string, unknown> | null>(null);
  const { usingMem, setUsingMem } = useRam(configs, totalmem);
  const [introPhase, setIntroPhase] = useState<IntroPhase>(() => {
    try {
      return sessionStorage.getItem("ctw_intro_seen") === "1" ? "done" : "playing";
    } catch {
      return "playing";
    }
  });

  const revealIntro = () => {
    try {
      sessionStorage.setItem("ctw_intro_seen", "1");
    } catch {
      // sessionStorage is only an optimisation for reloads in the same window.
    }
    setIntroPhase("revealing");
  };

  
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [onboardingDone, setOnboardingDone] = useState<boolean>(
    () => localStorage.getItem("ctw_onboarding_done") === "1"
  );

  useEffect(() => {
    const token = localStorage.getItem("ctw_auth_token");
    const username = localStorage.getItem("ctw_username");
    const expiresAt = Number(localStorage.getItem("ctw_session_exp") ?? 0);
    const validNick = Boolean(username && /^[A-Za-z0-9_]{3,16}$/.test(username));
    const notExpired = expiresAt === 0 || expiresAt * 1000 > Date.now();

    if (token && username && validNick && notExpired) {
      setIsAuthenticated(true);
      void window.launcherAPI?.setAuthStatus?.(true, token, username);
    } else if (token || username) {
      
      localStorage.removeItem("ctw_auth_token");
      localStorage.removeItem("ctw_username");
      localStorage.removeItem("ctw_session_exp");
    }
    setIsCheckingAuth(false);
  }, []);

  useEffect(() => {
    if (!window.launcherAPI) {
      setLoadError("Нет доступа к API лаунчера. Переустанови приложение.");
      return;
    }

    window.launcherAPI
      .getConfigs()
      .then(setConfigs)
      .catch((error) => {
        console.error(error);
        setLoadError("Не удалось прочитать настройки лаунчера.");
      });

    window.launcherAPI.getMemSize().then(setTotalmem).catch(console.error);
  }, []);

  // Синхронизация времени в игре с профилем на сайте CTW.
  useEffect(() => {
    if (!isAuthenticated || !window.launcherAPI?.onMinecraft) return;
    const token = localStorage.getItem("ctw_auth_token") || "";
    if (!token) return;
    const stop = window.launcherAPI.onMinecraft((status) => {
      const key = "ctw_play_started_at";
      if (status) {
        if (!localStorage.getItem(key)) localStorage.setItem(key, String(Date.now()));
        return;
      }
      const started = Number(localStorage.getItem(key) || 0);
      if (!started) return;
      localStorage.removeItem(key);
      const minutes = Math.floor((Date.now() - started) / 60000);
      if (minutes <= 0) return;
      void fetch("https://ctwmc.shop/api/launcher_profile.php", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "sync", playtime_delta: Math.min(minutes, 1440), last_launch_at: new Date().toISOString() }),
      }).catch(() => undefined);
    });
    return stop;
  }, [isAuthenticated]);

  let content: ReactNode;

  if (loadError) {
    content = (
      <div className="launcher-loading">
        <span className="launcher-loading__error">{loadError}</span>
        <button
          type="button"
          className="launcher-restore"
          onClick={() => window.location.reload()}
        >
          Перезапустить
        </button>
      </div>
    );
  } else if (isCheckingAuth || !configs) {
    content = (
      <div className="launcher-loading">
        <span className="launcher-loading__mark" aria-hidden="true" />
        <span>Загрузка…</span>
      </div>
    );
  } else if (!isAuthenticated) {
    
    content = <Login onLoginSuccess={() => setIsAuthenticated(true)} />;
  } else if (!onboardingDone) {
    content = <Onboarding onDone={() => setOnboardingDone(true)} />;
  } else {
    content = (
      <HashRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/mods" element={<Mods />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/support" element={<Support />} />
          <Route
            path="/settings"
            element={
              <Settings
                totalmem={totalmem}
                onChange={setUsingMem}
                usingmem={usingMem}
                configs={configs}
                setConfigs={setConfigs}
              />
            }
          />
        </Routes>
        <Layout configs={configs} usingmem={usingMem} />
      </HashRouter>
    );
  }

  return (
    <>
      {introPhase !== "done" && (
        <CinematicIntro
          onReveal={revealIntro}
          onDone={() => setIntroPhase("done")}
        />
      )}
      <UpdateExperience />
      <div className={`app-shell${introPhase === "playing" ? " app-shell--intro" : ""}`}>
        <TitleBar />
        <SnowEffect />
        <div className="app-shell__content">{content}</div>
      </div>
    </>
  );
}

function App() {
  return (
    <Tooltip.Provider delay={300}>
      <AppContent />
    </Tooltip.Provider>
  );
}

export default App;
