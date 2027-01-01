import { useEffect, useState } from "react";
import type { UpdateInfo } from "@ctw/shared";

const CELLS = 32;

function normalizeVersion(version?: string): string {
  if (!version) return "";
  return version.startsWith("v") ? version : `v${version}`;
}

/**
 * Полноэкранный пиксельный экран автообновления.
 * Появляется после интро, когда лаунчер уже скачивает обновление,
 * и не требует никаких кнопок: установка и перезапуск происходят сами.
 */
export default function UpdateExperience() {
  const [info, setInfo] = useState<UpdateInfo | null>(null);

  useEffect(() => {
    if (!window.launcherAPI?.onUpdate) return;
    const unsubscribe = window.launcherAPI.onUpdate(setInfo);
    // Lightweight local preview hook for QA: lets us inspect the pixel update
    // screen without waiting for a real GitHub release download.
    const onPreview = (event: Event) => {
      const detail = (event as CustomEvent<UpdateInfo | null>).detail;
      if (detail === null) setInfo(null);
      else if (detail && typeof detail === "object") setInfo(detail);
    };
    window.addEventListener("ctw:update-preview", onPreview);
    return () => {
      unsubscribe?.();
      window.removeEventListener("ctw:update-preview", onPreview);
    };
  }, []);

  if (
    !info ||
    (info.state !== "available" &&
      info.state !== "downloading" &&
      info.state !== "downloaded" &&
      info.state !== "installing")
  ) {
    return null;
  }

  const state = info.state;
  const version = normalizeVersion(info.version);
  const percent =
    state === "downloaded" || state === "installing"
      ? 100
      : Math.max(0, Math.min(100, Math.round(info.percent ?? 0)));
  const activeCells =
    state === "downloaded" || state === "installing"
      ? CELLS
      : state === "available"
        ? 0
        : Math.max(percent > 0 ? 1 : 0, Math.round((percent / 100) * CELLS));

  const stage =
    state === "available"
      ? "ПОДГОТОВКА"
      : state === "downloading"
        ? "ЗАГРУЗКА"
        : state === "downloaded"
          ? "ГОТОВО"
          : "УСТАНОВКА";

  const title =
    state === "available"
      ? "Найдено обновление"
      : state === "downloading"
        ? "Обновляем лаунчер"
        : state === "downloaded"
          ? "Обновление готово"
          : "Перезапускаем лаунчер";

  const note =
    state === "available"
      ? "Готовим загрузку. Всё произойдёт само — нажимать ничего не нужно."
      : state === "downloading"
        ? "Качаем обновление внутри лаунчера. Мастер установки не откроется."
        : state === "downloaded"
          ? "Секунда — тихо установим обновление и запустим новую версию."
          : "Устанавливаем без сетупа и автоматически перезапускаем лаунчер…";

  const footLeft =
    state === "downloading" && info.message
      ? info.message
      : state === "available"
        ? "Проверяем пакет · ожидание потока"
        : state === "downloaded"
          ? "Пакет загружен · готов к тихой установке"
          : "Тихая установка · перезапуск без мастера";

  const footRight = state === "installing" ? "ПЕРЕЗАПУСК" : state === "downloaded" ? "СКОРО" : `${percent}%`;

  return (
    <div
      className={`pixel-update pixel-update--${state}`}
      role="status"
      aria-live="polite"
      aria-label={`${title}. ${note}`}
    >
      <div className="pixel-update__grid" aria-hidden="true" />
      <div className="pixel-update__card">
        <div className="pixel-update__top">
          <span className="pixel-update__brand">
            CTW <i>//</i> AUTO UPDATE
          </span>
          <span className="pixel-update__pips" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
        </div>

        <div className="pixel-update__body">
          <div className="pixel-update__logo-wrap" aria-hidden="true">
            <img className="pixel-update__logo" src="./logo.png" alt="" />
            <span className="pixel-update__logo-shadow" />
          </div>
          <div className="pixel-update__copy">
            <p className="pixel-update__stage">
              {stage}
              {version && <span className="pixel-update__version">{version}</span>}
            </p>
            <h2 className="pixel-update__title">{title}</h2>
            <p className="pixel-update__note">{note}</p>
          </div>
        </div>

        <div className="pixel-update__meter">
          <div className="pixel-update__readout">
            <span className="pixel-update__percent">{percent}</span>
            <span className="pixel-update__unit">%</span>
          </div>
          <div
            className="pixel-update__bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label="Прогресс обновления"
          >
            {Array.from({ length: CELLS }, (_, index) => (
              <span
                key={index}
                className={index < activeCells ? "is-on" : undefined}
                aria-hidden="true"
              />
            ))}
            {state === "available" && <span className="pixel-update__scanner" aria-hidden="true" />}
          </div>
        </div>

        <div className="pixel-update__foot">
          <span>{footLeft}</span>
          <span className="pixel-update__foot-right">
            <i className="pixel-update__blink" aria-hidden="true" />
            {footRight}
          </span>
        </div>
      </div>
    </div>
  );
}
