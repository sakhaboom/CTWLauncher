import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeSlash } from "@phosphor-icons/react";

const SITE = "https://ctwserver.webhm.pro";
const BACKDROP = "./bg1.jpg";

type LoginAnswer = {
  success?: boolean;
  message?: string;
  token?: string;
  username?: string;
  expires_at?: number;
  user?: { username?: string };
};

export default function Login({ onLoginSuccess }: { onLoginSuccess: () => void }) {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [siteState, setSiteState] = useState<{
    state: "checking" | "ok" | "fail";
    ms?: number;
  }>({ state: "checking" });

  const checkSite = async () => {
    setSiteState({ state: "checking" });
    const started = performance.now();
    try {
      const response = await fetch(`${SITE}/api/launcher_news.php`, { cache: "no-store" });
      if (!response.ok) throw new Error(String(response.status));
      setSiteState({ state: "ok", ms: Math.round(performance.now() - started) });
    } catch {
      setSiteState({ state: "fail" });
    }
  };

  useEffect(() => {
    void checkSite();
  }, []);

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;

    setError("");
    setPending(true);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);

    try {
      const response = await fetch(`${SITE}/api/launcher_auth.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
        signal: controller.signal,
      });

      const data = (await response.json()) as LoginAnswer;
      const nickname = data.username || data.user?.username || "";

      if (data.success && nickname) {
        if (!/^[A-Za-z0-9_]{3,16}$/.test(nickname)) {
          setError(
            "Ник в аккаунте CTW не подходит для Minecraft: нужно 3–16 символов A–Z, 0–9 или _."
          );
          return;
        }

        if (!data.token) {
          setError(
            "Сайт не выдал сессию. Проверь, что api/launcher_auth.php загружен на сервер."
          );
          return;
        }

        const token = data.token;

        localStorage.setItem("ctw_auth_token", token);
        localStorage.setItem("ctw_username", nickname);
        localStorage.setItem(
          "ctw_session_exp",
          String(data.expires_at ?? Math.floor(Date.now() / 1000) + 43_200)
        );
        window.dispatchEvent(new Event("authChanged"));

        await window.launcherAPI?.setAuthStatus?.(true, token, nickname);
        onLoginSuccess();
        return;
      }

      setError(data.message || "Не удалось войти. Проверь логин и пароль.");
    } catch (err) {
      const aborted = err instanceof Error && err.name === "AbortError";
      setError(
        aborted ? "Сайт не ответил за 15 секунд. Попробуй ещё раз." : "Сайт недоступен. Попробуй позже."
      );
    } finally {
      clearTimeout(timeout);
      setPending(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth__visual">
        <img className="auth__image" src={BACKDROP} alt="" />
        <div className="auth__scrim" />
        <div className="auth__brand">
          <img className="auth__logo" src="./logo-bright.png" alt="CTW" />
          <span className="auth__kicker">CTW Launcher</span>
          <span className="auth__wordmark">
            CREATE
            <br />
            THE WORLD
          </span>
          <span className="auth__sub">Minecraft сервер · сезон 3</span>
        </div>
      </div>

      <div className="auth__panel">
        <div className="auth__panel-inner">
          <p className="auth__eyebrow">Вход в лаунчер</p>
          <h1 className="auth__title">Авторизация</h1>
          <p className="auth__hint">
            Используй аккаунт сайта Create The World — тот же логин и пароль.
          </p>

          <form className="auth__form" onSubmit={handleLogin}>
            <label className="field">
              <span className="field__label">Логин или email</span>
              <input
                className="field__input"
                type="text"
                name="login"
                autoComplete="username"
                spellCheck={false}
                value={login}
                onChange={(event) => setLogin(event.target.value)}
                required
              />
            </label>

            <label className="field">
              <span className="field__label">Пароль</span>
              <span className="field__wrap">
                <input
                  className="field__input field__input--password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  onKeyUp={(event) =>
                    setCapsLock(event.getModifierState?.("CapsLock") ?? false)
                  }
                  required
                />
                <button
                  type="button"
                  className="field__eye"
                  aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
                  title={showPassword ? "Скрыть пароль" : "Показать пароль"}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? (
                    <EyeSlash size={16} aria-hidden="true" />
                  ) : (
                    <Eye size={16} aria-hidden="true" />
                  )}
                </button>
              </span>
            </label>

            {capsLock && (
              <p className="field__hint" role="status">
                Caps Lock включён
              </p>
            )}

            {error && (
              <p className="auth__error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="auth__submit" disabled={pending}>
              {pending ? "Проверяем…" : "Войти"}
            </button>
          </form>

          <p className="auth__footer">
            Нет аккаунта?{" "}
            <a href={`${SITE}/register.php`} target="_blank" rel="noreferrer">
              Зарегистрируйся на сайте
            </a>
          </p>
          <p className="auth__footer auth__footer--muted">
            Забыл пароль?{" "}
            <a href={`${SITE}/index.php`} target="_blank" rel="noreferrer">
              Восстанови на сайте
            </a>
          </p>
          <p className="auth__note">Без входа в аккаунт запуск игры недоступен.</p>

          <p className={`auth__site auth__site--${siteState.state}`} role="status">
            <span className="auth__site-dot" aria-hidden="true" />
            {siteState.state === "checking"
              ? "Проверяем сайт…"
              : siteState.state === "ok"
                ? `Сайт доступен · ${siteState.ms} мс`
                : "Сайт не отвечает — вход может не сработать"}
            {siteState.state === "fail" && (
              <button type="button" className="auth__site-retry" onClick={() => void checkSite()}>
                Повторить
              </button>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
