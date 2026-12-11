import { useEffect, useMemo, useState } from "react";
import {
  ArrowsClockwise,
  DownloadSimple,
  FolderOpen,
  MagnifyingGlass,
  Package,
} from "@phosphor-icons/react";
import type { DiskSpace, PackInfo } from "@jenison/shared";

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 Б";
  const units = ["Б", "КБ", "МБ", "ГБ"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

function plural(count: number, one: string, few: string, many: string): string {
  const mod100 = count % 100;
  const mod10 = count % 10;
  if (mod100 >= 11 && mod100 <= 14) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

const BADGES: Record<string, { label: string; className: string }> = {
  ok: { label: "установлен", className: "mods__badge--ok" },
  stale: { label: "обновить", className: "mods__badge--stale" },
  missing: { label: "не скачан", className: "mods__badge--missing" },
};

export default function Mods() {
  const [pack, setPack] = useState<PackInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "missing" | "stale">("all");
  const [syncing, setSyncing] = useState(false);
  const [disk, setDisk] = useState<DiskSpace | null>(null);

  const sync = async () => {
    if (!window.launcherAPI?.syncPack) return;
    setSyncing(true);
    try {
      await window.launcherAPI.syncPack();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Не удалось докачать файлы сборки."
      );
    } finally {
      setSyncing(false);
      await load();
    }
  };

  const load = async () => {
    if (!window.launcherAPI?.getPackInfo) {
      setError("Лаунчер не умеет читать сборку — переустанови приложение.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const info = await window.launcherAPI.getPackInfo();
      setPack(info);
      try {
        setDisk(await window.launcherAPI.getDiskSpace());
      } catch {
        setDisk(null);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось прочитать манифест сборки.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    if (!pack) return [];
    const needle = query.trim().toLowerCase();
    return pack.files.filter((file) => {
      if (filter === "missing" && file.state !== "missing") return false;
      if (filter === "stale" && file.state !== "stale") return false;
      if (!needle) return true;
      return file.name.toLowerCase().includes(needle);
    });
  }, [pack, query, filter]);

  const counts = useMemo(() => {
    if (!pack) return { all: 0, missing: 0, stale: 0 };
    return {
      all: pack.files.length,
      missing: pack.files.filter((file) => file.state === "missing").length,
      stale: pack.files.filter((file) => file.state === "stale").length,
    };
  }, [pack]);

  const missing = pack ? pack.files.length - pack.installed : 0;

  const neededBytes = useMemo(() => {
    if (!pack) return 0;
    return pack.files
      .filter((file) => file.state !== "ok")
      .reduce((sum, file) => sum + file.size, 0);
  }, [pack]);

  return (
    <main className="launcher-page launcher-page--mods">
      <div className="mods__head">
        <div>
          <h1 className="launcher-title">Моды сборки</h1>
          <p className="mods__sub">
            {pack
              ? `${pack.files.length} ${plural(
                  pack.files.length,
                  "файл",
                  "файла",
                  "файлов"
                )} · ${formatBytes(pack.totalBytes)} · установлено ${pack.installed}`
              : "Читаем манифест сборки…"}
          </p>
        </div>

        <div className="mods__actions">
          <button
            type="button"
            className="mods__refresh mods__refresh--ghost"
            onClick={() => {
              void window.launcherAPI.openModsDir();
            }}
          >
            <FolderOpen size={14} aria-hidden="true" />
            Папка
          </button>
          <button
            type="button"
            className="mods__refresh mods__refresh--sync"
            disabled={syncing || !pack?.online || missing === 0}
            onClick={() => void sync()}
          >
            <DownloadSimple size={14} aria-hidden="true" />
            {syncing ? "Докачиваем…" : missing > 0 ? `Докачать ${missing}` : "Всё на месте"}
          </button>
          <button type="button" className="mods__refresh" onClick={() => void load()} disabled={loading}>
            <ArrowsClockwise size={14} aria-hidden="true" />
            {loading ? "Обновляем" : "Обновить"}
          </button>
        </div>
      </div>

      {pack && (
        <div className="mods__bar" role="status" aria-live="polite">
          <span className={`mods__dot${pack.online ? " mods__dot--ok" : " mods__dot--fail"}`} aria-hidden="true" />
          <span className="mods__state">
            {pack.online ? "Манифест получен" : "Сервер сборки недоступен"}
          </span>
          {missing > 0 && <span className="mods__hint">не хватает {missing}</span>}
          {disk && (
            <span
              className={`mods__hint mods__hint--disk${
                neededBytes > disk.free ? " mods__hint--warn" : ""
              }`}
              title={`Свободно ${formatBytes(disk.free)} из ${formatBytes(disk.total)}`}
            >
              свободно {formatBytes(disk.free)}
            </span>
          )}
        </div>
      )}

      <label className="mods__search">
        <MagnifyingGlass size={15} aria-hidden="true" />
        <input
          type="search"
          value={query}
          placeholder="Поиск по названию мода"
          onChange={(event) => setQuery(event.target.value)}
          spellCheck={false}
        />
      </label>

      <div className="mods__filters" role="tablist" aria-label="Фильтр модов">
        {(
          [
            { id: "all", label: "Все", count: counts.all },
            { id: "missing", label: "Не скачаны", count: counts.missing },
            { id: "stale", label: "Обновить", count: counts.stale },
          ] as const
        ).map((chip) => (
          <button
            key={chip.id}
            type="button"
            role="tab"
            aria-selected={filter === chip.id}
            className={`mods__chip${filter === chip.id ? " mods__chip--active" : ""}`}
            onClick={() => setFilter(chip.id)}
          >
            {chip.label}
            <span className="mods__chip-count">{chip.count}</span>
          </button>
        ))}
      </div>

      {error && <p className="mods__error">{error}</p>}

      {!error && pack && !pack.online && (
        <div className="mods__error mods__error--row">
          <span>
            Лаунчер не смог получить манифест. Проверь соединение или запусти сервер сборки — список
            появится после обновления.
          </span>
          <button type="button" className="mods__retry" onClick={() => void load()}>
            Повторить
          </button>
        </div>
      )}

      {!error && pack && pack.files.length === 0 && (
        <p className="mods__empty">В манифесте пока нет файлов сборки.</p>
      )}

      {!error && filtered.length > 0 && (
        <div className="mods__list">
          {filtered.map((file) => {
            const badge = BADGES[file.state] ?? BADGES.missing;
            return (
              <div className="mods__row" key={file.path}>
                <Package size={16} aria-hidden="true" className="mods__icon" />
                <span className="mods__name" title={file.path}>
                  {file.name}
                </span>
                <span className="mods__size">{formatBytes(file.size)}</span>
                <span className={`mods__badge ${badge.className}`}>{badge.label}</span>
              </div>
            );
          })}
        </div>
      )}

      {!error && pack && pack.files.length > 0 && filtered.length === 0 && (
        <p className="mods__empty">По запросу «{query}» ничего не нашлось.</p>
      )}
    </main>
  );
}
