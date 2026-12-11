import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DiscordLogo, TelegramLogo, WarningCircle } from "@phosphor-icons/react";
import type { LauncherInfo, PackInfo } from "@jenison/shared";

const SITE = "https://ctwserver.webhm.pro";
const DISCORD = "https://discord.gg/rcjT6GZEzB";
const TELEGRAM = "https://t.me/CTW_Create";

// Файлы лежат в packages/renderer/static и раздаются рядом с index.html,
// поэтому пути относительные — это работает и в dev, и в собранном .exe.
const BACKGROUNDS = ["./bg1.jpg", "./bg2.jpg", "./bg3.jpg"];

/** Сколько кадр держится до следующего. */
const SLIDE_INTERVAL = 11000;
/** Длительность проявления. */
const FADE_MS = 1600;
/** За сколько кадр «наезжает» камерой. */
const ZOOM_MS = 14000;

type NewsItem = {
  id: number;
  title: string;
  preview?: string;
  created_at: string;
};

type ServerStatus = {
  online: boolean;
  players: number;
  max: number;
};

const EMPTY_STATUS: ServerStatus = { online: false, players: 0, max: 0 };

/**
 * Один кадр фона. Анимация считается в JS и пишется в inline-стили:
 * так она не зависит от CSS-переходов и системных настроек анимаций.
 */
function BackgroundSlide({ src }: { src: string }) {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;

    const image = layer.firstElementChild as HTMLElement | null;
    const startedAt = performance.now();
    let frame = 0;

    const render = (now: number) => {
      const age = now - startedAt;
      layer.style.opacity = String(Math.min(1, age / FADE_MS));

      if (image) {
        const zoom = 1.03 + 0.11 * Math.min(1, age / ZOOM_MS);
        image.style.transform = `scale(${zoom.toFixed(4)})`;
      }

      frame = requestAnimationFrame(render);
    };

    frame = requestAnimationFrame(render);

    // В свёрнутом окне анимация не нужна: не жжём CPU и батарею.
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (!frame) {
        frame = requestAnimationFrame(render);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={layerRef} className="stage__slide" style={{ opacity: 0 }}>
      <img src={src} alt="" />
    </div>
  );
}

function parseNews(payload: unknown): NewsItem[] {
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as { news?: unknown })?.news)
      ? ((payload as { news: unknown[] }).news as unknown[])
      : [];

  return list
    .filter((item): item is Record<string, unknown> => Boolean(item))
    .map((item, index) => ({
      id: Number(item.id ?? index),
      title: String(item.title ?? "").trim(),
      preview: String(item.preview ?? "").trim(),
      created_at: String(item.created_at ?? ""),
    }))
    .filter((item) => item.title.length > 0);
}

function formatDate(value: string): string {
  if (!value) return "";
  const date = new Date(value.replace(" ", "T"));
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("ru-RU", { day: "2-digit", month: "short" });
}

export default function Home() {
  const [info, setInfo] = useState<LauncherInfo | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [username, setUsername] = useState("");
  const [status, setStatus] = useState<ServerStatus>(EMPTY_STATUS);
  const [stack, setStack] = useState<number[]>([0]);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusCheckedAt, setStatusCheckedAt] = useState(0);
  const [statusChecking, setStatusChecking] = useState(false);
  const [pack, setPack] = useState<PackInfo | null>(null);
  const [gameRunning, setGameRunning] = useState(false);
  const navigate = useNavigate();

  const refreshStatus = async () => {
    setStatusChecking(true);
    try {
      const response = await fetch("https://api.mcsrvstat.us/3/ctw.mclan.ru");
      const data = await response.json();
      setStatus({
        online: Boolean(data?.online),
        players: Number(data?.players?.online ?? 0),
        max: Number(data?.players?.max ?? 0),
      });
    } catch {
      setStatus(EMPTY_STATUS);
    } finally {
      setStatusCheckedAt(Date.now());
      setStatusChecking(false);
    }
  };

  // --- Фон: два кадра, новый проявляется поверх предыдущего ---------------
  useEffect(() => {
    BACKGROUNDS.forEach((src) => {
      const image = new Image();
      image.src = src;
    });
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setStack((prev) => {
        const last = prev[prev.length - 1];
        return [last, (last + 1) % BACKGROUNDS.length];
      });
    }, SLIDE_INTERVAL);

    return () => clearInterval(timer);
  }, []);

  // --- Данные -------------------------------------------------------------
  useEffect(() => {
    const savedNick = localStorage.getItem("ctw_username");
    if (savedNick) setUsername(savedNick);

    if (window.launcherAPI?.getLauncherInfo) {
      window.launcherAPI
        .getLauncherInfo()
        .then(setInfo)
        .catch((error) => console.error("Не удалось получить данные сборки:", error));
    }

    if (window.launcherAPI?.getPackInfo) {
      window.launcherAPI
        .getPackInfo()
        .then(setPack)
        .catch(() => setPack(null));
    }

    let unsubscribeLaunch: (() => void) | undefined;
    if (window.launcherAPI?.onMinecraft) {
      unsubscribeLaunch = window.launcherAPI.onMinecraft((status) => setGameRunning(status));
    }

    const controller = new AbortController();

    const loadNews = async () => {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const response = await fetch(`${SITE}/api/launcher_news.php`, {
            signal: controller.signal,
            cache: "no-store",
          });
          if (!response.ok) return;
          setNews(parseNews(await response.json()));
          return;
        } catch (error) {
          if (controller.signal.aborted) return;
          if (attempt === 1) {
            console.error("Не удалось загрузить новости:", error);
            return;
          }
          // Короткая пауза и один повтор: первый запрос иногда рвётся на старте.
          await new Promise((resolve) => setTimeout(resolve, 600));
          if (controller.signal.aborted) return;
        }
      }
    };

    void loadNews();

    const loadStatus = () => {
      fetch("https://api.mcsrvstat.us/3/ctw.mclan.ru")
        .then((response) => response.json())
        .then((data) => {
          setStatus({
            online: Boolean(data?.online),
            players: Number(data?.players?.online ?? 0),
            max: Number(data?.players?.max ?? 0),
          });
        })
        .catch(() => setStatus(EMPTY_STATUS))
        .finally(() => setStatusCheckedAt(Date.now()));
    };

    loadStatus();
    const statusTimer = setInterval(loadStatus, 60_000);

    return () => {
      controller.abort();
      clearInterval(statusTimer);
      unsubscribeLaunch?.();
    };
  }, []);

  const server = info?.servers?.[0];
  const ip = server?.ip || "ctw.mclan.ru";

  const version = useMemo(() => {
    if (!info) return "Сборка не загружена";
    const loader = info.loader ? info.loader.toUpperCase() : "";
    const loaderVersion = info.loaderVersion ? ` ${info.loaderVersion}` : "";
    return [info.mcVersion, `${loader}${loaderVersion}`.trim()]
      .filter(Boolean)
      .join(" · ");
  }, [info]);

  const newsItems = useMemo(() => news.slice(0, 3), [news]);

  const logout = () => {
    void window.launcherAPI?.setAuthStatus?.(false, "", "");
    localStorage.removeItem("ctw_auth_token");
    localStorage.removeItem("ctw_username");
    window.location.reload();
  };

  const copyIp = async () => {
    try {
      await navigator.clipboard.writeText(ip);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch (error) {
      console.error("Не удалось скопировать IP:", error);
    }
  };

  return (
    <main className="hero">
      <div className="stage" aria-hidden="true">
        {stack.map((index) => (
          <BackgroundSlide key={index} src={BACKGROUNDS[index]} />
        ))}
        <div className="stage__scrim" />
      </div>

      <div className="hero__grid">
        <section className="intro">
          <p className="kicker">
            <span className="kicker__bar" aria-hidden="true" />
            Сезон 3 · мир открыт
            {gameRunning && (
              <span className="kicker__live">
                <span className="kicker__live-dot" aria-hidden="true" />
                игра запущена
              </span>
            )}
          </p>

          <h1 className="intro__title">
            CREATE
            <br />
            THE WORLD
          </h1>

          <div className="intro__lead">
            <span className="intro__rule" aria-hidden="true" />
            <p>
              Сборка, моды и мир, которые мы собираем вместе с игроками.
              Заходи на сервер — он уже ждёт.
            </p>
          </div>

          <div className="status">
            <div className="status__cell">
              <span className="status__label">Сервер</span>
              <span
                className={`status__value status__value--${
                  status.online ? "online" : "offline"
                }`}
              >
                <span className="status__dot" aria-hidden="true" />
                {status.online ? "Онлайн" : "Офлайн"}
              </span>
            </div>

            <div className="status__cell">
              <span className="status__label">Игроки</span>
              <span className="status__value">
                {status.players}
                <span className="status__value-total"> / {status.max || "—"}</span>
              </span>
            </div>

            <button
              type="button"
              className="status__cell status__cell--copy"
              onClick={copyIp}
              title="Скопировать IP"
            >
              <span className="status__label">IP адрес</span>
              <span className="status__value status__value--mono">
                {copied ? "Скопировано" : ip}
              </span>
            </button>
          </div>

          {pack?.online && pack.files.length > pack.installed && (
            <button type="button" className="pack-hint" onClick={() => navigate("/mods")}>
              <WarningCircle size={15} weight="duotone" aria-hidden="true" />
              <span className="pack-hint__text">
                В сборке не хватает {pack.files.length - pack.installed} модов — открыть список
              </span>
            </button>
          )}

          {!status.online && (
            <div className="status-note" role="status" aria-live="polite">
              <span
                className="status-note__text"
                title={
                  statusCheckedAt > 0
                    ? `Проверено в ${new Date(statusCheckedAt).toLocaleTimeString("ru-RU", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`
                    : undefined
                }
              >
                Сервер не отвечает — похоже, на хостинге тех. работы.
              </span>
              <button
                type="button"
                className="status-note__retry"
                onClick={refreshStatus}
                disabled={statusChecking}
              >
                {statusChecking ? "Проверяем…" : "Проверить снова"}
              </button>
            </div>
          )}

          <section className="news">
            <div className="news__head">
              <h2 className="news__title">Новости</h2>
              <a
                className="news__all"
                href={`${SITE}/news.php`}
                target="_blank"
                rel="noreferrer"
              >
                Все новости
              </a>
            </div>

            {newsItems.length > 0 ? (
              <ul className="news__list">
                {newsItems.map((item, index) => (
                  <li key={`${item.id}-${index}`}>
                    <a
                      className="news__item"
                      href={`${SITE}/news.php`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="news__index">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="news__body">
                        <span className="news__name">{item.title}</span>
                        {item.preview && (
                          <span className="news__preview">{item.preview}</span>
                        )}
                      </span>
                      <span className="news__date">{formatDate(item.created_at)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="news__empty">
                Новости подтянутся с сайта, как только он ответит. Расписание
                событий и обновления сборки публикуем там.
              </p>
            )}
          </section>
        </section>

        <aside className="account">
          <div className="account__head">
            {avatarBroken ? (
              <span className="account__avatar account__avatar--fallback">
                {(username || "CTW").slice(0, 2).toUpperCase()}
              </span>
            ) : (
              <img
                className="account__avatar"
                src={`https://mc-heads.net/avatar/${encodeURIComponent(
                  username || "Steve"
                )}/64`}
                alt=""
                onError={() => setAvatarBroken(true)}
              />
            )}

            <div className="account__identity">
              <span className="account__label">Аккаунт CTW</span>
              <span className="account__name">{username || "Игрок"}</span>
            </div>
          </div>

          <dl className="account__meta">
            <div className="account__row">
              <dt>Сборка</dt>
              <dd>{version}</dd>
            </div>
            <div className="account__row">
              <dt>Сервер</dt>
              <dd className="account__mono">{ip}</dd>
            </div>
            <div className="account__row">
              <dt>Моды</dt>
              <dd>
                {!pack
                  ? "…"
                  : !pack.online
                    ? "нет данных"
                    : `${pack.files.length} · не хватает ${pack.files.length - pack.installed}`}
              </dd>
            </div>
            <div className="account__row">
              <dt>Ник</dt>
              <dd className="account__ok">Привязан к сайту</dd>
            </div>
          </dl>

          <button type="button" className="account__logout" onClick={logout}>
            Выйти из аккаунта
          </button>

          <div className="account__social">
            <a href={DISCORD} target="_blank" rel="noreferrer">
              <DiscordLogo size={16} aria-hidden="true" />
              Discord
            </a>
            <a href={TELEGRAM} target="_blank" rel="noreferrer">
              <TelegramLogo size={16} aria-hidden="true" />
              Telegram
            </a>
          </div>
        </aside>
      </div>
    </main>
  );
}
