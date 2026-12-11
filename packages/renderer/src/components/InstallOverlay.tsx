import { useEffect, useMemo, useState } from "react";
import { RocketLaunch } from "@phosphor-icons/react";
import type { DownloadStatus } from "@jenison/shared";

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 Б";
  const units = ["Б", "КБ", "МБ", "ГБ"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit <= 1 ? 0 : 1)} ${units[unit]}`;
}

function formatElapsed(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return minutes > 0 ? `${minutes}:${String(rest).padStart(2, "0")}` : `${rest} с`;
}

/**
 * Полноэкранная накладка на время установки/скачивания сборки.
 * Нижняя тонкая полоса остаётся для мелких фаз, а долгую установку
 * видно крупно: что качается, сколько уже, сколько прошло времени.
 */
export default function InstallOverlay() {
  const [status, setStatus] = useState<DownloadStatus | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!window.launcherAPI?.onDownloadStatus) return;

    return window.launcherAPI.onDownloadStatus((next) => {
      setStatus(next);
      if (next.active && next.title) {
        setStartedAt((prev) => prev ?? Date.now());
      } else {
        setStartedAt(null);
      }
    });
  }, []);

  useEffect(() => {
    if (startedAt == null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [startedAt]);

  const percent = useMemo(() => {
    if (!status) return null;
    if (status.totalBytes && status.loadedBytes != null && status.totalBytes > 0) {
      return Math.min(100, Math.round((status.loadedBytes / status.totalBytes) * 100));
    }
    if (status.totalItems && status.completedItems != null && status.totalItems > 0) {
      return Math.min(100, Math.round((status.completedItems / status.totalItems) * 100));
    }
    return null;
  }, [status]);

  if (!status || !status.active || !status.title || startedAt == null) return null;

  const elapsed = Math.max(0, Math.round((now - startedAt) / 1000));
  const bytesLine =
    status.totalBytes && status.loadedBytes != null
      ? `${formatBytes(status.loadedBytes)} / ${formatBytes(status.totalBytes)}`
      : null;
  const itemsLine =
    status.totalItems && status.completedItems != null
      ? `${status.completedItems} / ${status.totalItems} файлов`
      : null;

  return (
    <div className="install-overlay" role="dialog" aria-modal="true" aria-label="Установка сборки">
      <div className="install-card">
        <div className="install-card__head">
          <img className="install-card__logo" src="./logo.png" alt="" aria-hidden="true" />
          <div>
            <p className="install-card__kicker">CTW Launcher</p>
            <h2 className="install-card__title">
              <RocketLaunch size={18} weight="duotone" aria-hidden="true" />
              Подготовка сборки
            </h2>
          </div>
        </div>

        <p className="install-card__stage">{status.title}</p>

        <div
          className="install-card__track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent ?? undefined}
        >
          <span
            className={`install-card__fill${percent == null ? " install-card__fill--pulse" : ""}`}
            style={percent == null ? undefined : { width: `${percent}%` }}
          />
        </div>

        <div className="install-card__meta">
          <span className="install-card__percent">
            {percent == null ? "Подготовка…" : `${percent}%`}
          </span>
          <span className="install-card__details">
            {[bytesLine, itemsLine].filter(Boolean).join(" · ")}
          </span>
          <span className="install-card__elapsed">{formatElapsed(elapsed)}</span>
        </div>

        <p className="install-card__hint">
          Не закрывай лаунчер — окно закроется само, когда всё будет готово.
        </p>
      </div>
    </div>
  );
}
