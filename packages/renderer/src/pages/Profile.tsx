import { useEffect, useState } from "react";
import { ArrowSquareOut, Medal, Trophy, UserCircle } from "@phosphor-icons/react";

const API = "https://ctwmc.shop/api/launcher_profile.php";

type ProfileAchievement = {
  key: string;
  title: string;
  description: string;
  earned: boolean;
  current: number;
  goal: number;
  progress: number;
};

type ProfileBadge = {
  title: string;
  note?: string;
  frame?: string;
};

type ProfileData = {
  id: number;
  username: string;
  role: string;
  is_verified: boolean;
  registered_at: string;
  bio: string;
  minecraft_nick: string;
  profile_status: string;
  tags: string[];
  stats: {
    posts: number;
    topics: number;
    likes: number;
    days: number;
    achievements: number;
    achievements_total: number;
    playtime_minutes: number;
  };
  playtime_minutes: number;
  last_launch_at: string | null;
  last_build: string;
  last_skin: string;
  achievements: ProfileAchievement[];
  badges: ProfileBadge[];
  site_url: string;
  profile_url: string;
  settings_url: string;
};

function timeLabel(minutes: number): string {
  if (!minutes || minutes < 1) return "0 мин";
  if (minutes < 60) return `${minutes} мин`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${hours} ч${rest ? ` ${rest} мин` : ""}`;
}

function dateLabel(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value.replace(" ", "T"));
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("ru-RU", { day: "2-digit", month: "short", year: "numeric" });
}

function openUrl(url: string): void {
  if (window.launcherAPI?.openExternal) {
    void window.launcherAPI.openExternal(url);
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

export default function Profile() {
  const [data, setData] = useState<ProfileData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("ctw_auth_token") || "";
    const headers = { Authorization: `Bearer ${token}` };
    const load = async () => {
      try {
        const response = await fetch(API, { headers, cache: "no-store" });
        const payload = await response.json();
        if (payload?.ok && payload.data) {
          setData(payload.data as ProfileData);
          setError("");
        } else {
          setError(payload?.error || "Не удалось загрузить профиль.");
        }
      } catch {
        setError("Сайт CTW не отвечает. Проверь соединение и попробуй ещё раз.");
      } finally {
        setLoading(false);
      }
    };
    void load();
    // Сообщаем сайту актуальную сборку и последний запуск.
    void (async () => {
      try {
        const info = await window.launcherAPI?.getLauncherInfo?.();
        const last = await window.launcherAPI?.getLastLaunch?.();
        if (info || last) {
          await fetch(API, {
            method: "POST",
            headers: { ...headers, "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "sync",
              last_build: info ? `${info.mcVersion || ""} ${info.loader || ""} ${info.loaderVersion || ""}`.trim() : "",
              last_launch_at: last?.at || "",
              last_skin: last?.nickname || localStorage.getItem("ctw_username") || "",
            }),
          });
        }
      } catch {
        // Профиль остаётся доступным даже без синхронизации.
      }
    })();
  }, []);

  if (loading) {
    return (
      <main className="launcher-page launcher-page--profile">
        <div className="launcher-extra-state">Загружаем профиль…</div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="launcher-page launcher-page--profile">
        <div className="launcher-extra-state launcher-extra-state--error">
          <strong>Профиль недоступен</strong>
          <span>{error || "Попробуй войти заново."}</span>
        </div>
      </main>
    );
  }

  const frame = data.badges.find((badge) => badge.frame)?.frame || "";

  return (
    <main className="launcher-page launcher-page--profile">
      <div className="launcher-extra-head">
        <div>
          <p className="launcher-extra-eyebrow">CTW · ПРОФИЛЬ</p>
          <h1 className="launcher-title">Профиль игрока</h1>
          <p className="launcher-extra-lead">Твоя карточка CTW. Данные синхронизируются с сайтом; изменить их можно в личном кабинете.</p>
        </div>
        <div className="launcher-extra-head-actions">
          <button type="button" className="launcher-extra-link-btn" onClick={() => openUrl(data.profile_url)}>
            <UserCircle size={16} aria-hidden="true" /> Публичный профиль <ArrowSquareOut size={13} aria-hidden="true" />
          </button>
          <button type="button" className="launcher-extra-link-btn launcher-extra-link-btn--primary" onClick={() => openUrl(data.settings_url)}>
            Изменить на сайте <ArrowSquareOut size={13} aria-hidden="true" />
          </button>
        </div>
      </div>

      <section className={`launcher-profile-card${frame ? ` launcher-profile-card--${frame}` : ""}`}>
        <div className="launcher-profile-avatar">
          <UserCircle size={64} weight="duotone" aria-hidden="true" />
        </div>
        <div className="launcher-profile-main">
          <span className="launcher-profile-kicker">{data.role === "admin" ? "Администратор" : "Игрок CTW"}{data.is_verified ? " · Проверен" : ""}</span>
          <h2>{data.username}</h2>
          {data.profile_status && <p className="launcher-profile-status">«{data.profile_status}»</p>}
          {data.tags.length > 0 && <div className="launcher-profile-tags">{data.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}
          {data.bio && <p className="launcher-profile-bio">{data.bio}</p>}
        </div>
        <div className="launcher-profile-meta">
          <div><span>Minecraft-ник</span><strong>{data.minecraft_nick || data.username}</strong></div>
          <div><span>На сайте с</span><strong>{dateLabel(data.registered_at)}</strong></div>
          <div><span>Активная сборка</span><strong>{data.last_build || "—"}</strong></div>
          <div><span>Последний запуск</span><strong>{dateLabel(data.last_launch_at)}</strong></div>
        </div>
      </section>

      <div className="launcher-profile-stats">
        <div><strong>{data.stats.posts}</strong><span>Сообщений</span></div>
        <div><strong>{data.stats.topics}</strong><span>Тем</span></div>
        <div><strong>{data.stats.likes}</strong><span>Лайков</span></div>
        <div><strong>{data.stats.achievements}<small>/{data.stats.achievements_total}</small></strong><span>Ачивок</span></div>
        <div><strong>{timeLabel(data.playtime_minutes)}</strong><span>В игре</span></div>
      </div>

      <div className="launcher-profile-columns">
        <section className="launcher-extra-panel">
          <h3><Medal size={17} aria-hidden="true" /> Достижения</h3>
          <div className="launcher-mini-ach-list">
            {data.achievements.map((item) => (
              <div key={item.key} className={`launcher-mini-ach${item.earned ? " is-earned" : ""}`}>
                <span className="launcher-mini-ach-dot" aria-hidden="true" />
                <div><strong>{item.title}</strong><small>{item.earned ? "Получено" : `${item.current} / ${item.goal}`}</small></div>
              </div>
            ))}
          </div>
        </section>
        <section className="launcher-extra-panel">
          <h3><Trophy size={17} aria-hidden="true" /> Награды и статус</h3>
          {data.badges.length > 0 ? (
            <div className="launcher-badge-list">
              {data.badges.map((badge) => <div key={badge.title} className="launcher-badge-item"><Trophy size={15} aria-hidden="true" /><span><strong>{badge.title}</strong>{badge.note && <small>{badge.note}</small>}</span></div>)}
            </div>
          ) : (
            <p className="launcher-extra-note">Редких наград пока нет — участвуй в боях и событиях CTW.</p>
          )}
          <p className="launcher-extra-note">Все достижения и рекордсмены — на сайте в разделе «Достижения».</p>
          <button type="button" className="launcher-extra-link-btn" onClick={() => openUrl(`${data.site_url}/achievements.php?user=${data.id}`)}>
            Открыть достижения на сайте <ArrowSquareOut size={13} aria-hidden="true" />
          </button>
        </section>
      </div>
    </main>
  );
}
