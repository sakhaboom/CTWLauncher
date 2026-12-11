import { useCallback, useEffect, useState } from "react";
import { ArrowsClockwise } from "@phosphor-icons/react";
import type { LauncherInfo } from "@jenison/shared";

const SITE = "https://ctwserver.webhm.pro";

type State = "idle" | "checking" | "ok" | "warn" | "fail";

type Probe = {
  state: State;
  ms?: number;
  detail?: string;
};

const INITIAL: Record<string, Probe> = {
  site: { state: "idle" },
  server: { state: "idle" },
  pack: { state: "idle" },
};

async function timed<T>(run: () => Promise<T>): Promise<{ value: T; ms: number }> {
  const started = performance.now();
  const value = await run();
  return { value, ms: Math.round(performance.now() - started) };
}

export default function ConnectionStatus() {
  const [probes, setProbes] = useState<Record<string, Probe>>(INITIAL);
  const [checkedAt, setCheckedAt] = useState(0);
  const [checking, setChecking] = useState(false);

  const check = useCallback(async () => {
    if (checking) return;
    setChecking(true);
    setProbes({
      site: { state: "checking" },
      server: { state: "checking" },
      pack: { state: "checking" },
    });

    const next: Record<string, Probe> = {};

    try {
      const { ms } = await timed(() =>
        fetch(`${SITE}/api/launcher_news.php`, { cache: "no-store" }).then((res) => {
          if (!res.ok) throw new Error(String(res.status));
          return res.json();
        })
      );
      next.site = { state: "ok", ms, detail: "новости и вход" };
    } catch {
      next.site = { state: "fail", detail: "сайт не отвечает" };
    }

    try {
      const { value, ms } = await timed(() =>
        fetch("https://api.mcsrvstat.us/3/ctw.mclan.ru", { cache: "no-store" }).then((res) =>
          res.json()
        )
      );
      if (value?.online) {
        next.server = {
          state: "ok",
          ms,
          detail: `${value?.players?.online ?? 0} / ${value?.players?.max ?? 0} игроков`,
        };
      } else {
        next.server = { state: "warn", ms, detail: "сервер офлайн" };
      }
    } catch {
      next.server = { state: "fail", detail: "сервис статуса недоступен" };
    }

    try {
      const { value, ms } = await timed(() => window.launcherAPI.getLauncherInfo());
      const info = value as LauncherInfo | null;
      if (info?.mcVersion) {
        next.pack = {
          state: "ok",
          ms,
          detail: `${info.mcVersion} · ${String(info.loader).toUpperCase()}`,
        };
      } else {
        next.pack = { state: "warn", detail: "профиль сборки пуст" };
      }
    } catch {
      next.pack = { state: "fail", detail: "API сборок недоступен" };
    }

    setProbes(next);
    setCheckedAt(Date.now());
    setChecking(false);
  }, [checking]);

  useEffect(() => {
    void check();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows: Array<{ key: string; label: string }> = [
    { key: "site", label: "Сайт CTW" },
    { key: "server", label: "Сервер Minecraft" },
    { key: "pack", label: "API сборок" },
  ];

  return (
    <section className="launcher-settings-section">
      <div className="conn__head">
        <h2 className="launcher-subtitle">Соединение</h2>
        <button
          type="button"
          className="conn__refresh"
          onClick={() => void check()}
          disabled={checking}
        >
          <ArrowsClockwise size={14} aria-hidden="true" />
          {checking ? "Проверяем" : "Проверить"}
        </button>
      </div>

      <div className="conn">
        {rows.map((row) => {
          const probe = probes[row.key];
          return (
            <div className="conn__row" key={row.key}>
              <span className={`conn__dot conn__dot--${probe.state}`} aria-hidden="true" />
              <span className="conn__name">{row.label}</span>
              <span className="conn__state">
                {probe.state === "checking"
                  ? "проверяем…"
                  : probe.state === "ok"
                    ? `${probe.ms ?? "—"} мс`
                    : probe.state === "warn"
                      ? "нет связи"
                      : probe.state === "fail"
                        ? "ошибка"
                        : "—"}
              </span>
              <span className="conn__detail">{probe.detail ?? ""}</span>
            </div>
          );
        })}
      </div>

      <p className="launcher-settings-hint">
        {checkedAt > 0
          ? `Проверено в ${new Date(checkedAt).toLocaleTimeString("ru-RU", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })}. Замер — время ответа из твоей сети.`
          : "Проверяем доступность сайта, игрового сервера и API сборок."}
      </p>
    </section>
  );
}
