import { useEffect, useState } from "react";
import { ArrowClockwise, DownloadSimple, X } from "@phosphor-icons/react";
import type { UpdateInfo } from "@jenison/shared";

export default function UpdateBanner() {
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!window.launcherAPI?.onUpdate) return;
    return window.launcherAPI.onUpdate((next) => {
      setInfo(next);
      if (next.state === "available" || next.state === "downloading") {
        setDismissed(false);
      }
    });
  }, []);

  if (!info || dismissed) return null;

  const version = info.version ? ` ${info.version}` : "";

  if (info.state === "available") {
    return (
      <div className="update-bar update-bar--available" role="status">
        <DownloadSimple size={16} aria-hidden="true" />
        <span className="update-bar__text">
          Доступно обновление лаунчера{version}
        </span>
        <button
          type="button"
          className="update-bar__action"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await window.launcherAPI.downloadUpdate();
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Начинаем…" : "Скачать"}
        </button>
        <button
          type="button"
          className="update-bar__close"
          aria-label="Скрыть"
          onClick={() => setDismissed(true)}
        >
          <X size={12} aria-hidden="true" />
        </button>
      </div>
    );
  }

  if (info.state === "downloading") {
    const percent = info.percent ?? 0;
    return (
      <div className="update-bar update-bar--progress" role="status">
        <ArrowClockwise size={16} aria-hidden="true" className="update-bar__spin" />
        <span className="update-bar__text">Скачиваем обновление — {percent}%</span>
        <span className="update-bar__track" aria-hidden="true">
          <span className="update-bar__fill" style={{ width: `${percent}%` }} />
        </span>
      </div>
    );
  }

  if (info.state === "downloaded") {
    return (
      <div className="update-bar update-bar--ready" role="status">
        <DownloadSimple size={16} aria-hidden="true" />
        <span className="update-bar__text">
          Обновление{version} готово. Перезапустить лаунчер?
        </span>
        <button
          type="button"
          className="update-bar__action"
          onClick={() => {
            void window.launcherAPI.installUpdate();
          }}
        >
          Перезапустить
        </button>
        <button
          type="button"
          className="update-bar__close"
          aria-label="Позже"
          onClick={() => setDismissed(true)}
        >
          <X size={12} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return null;
}
