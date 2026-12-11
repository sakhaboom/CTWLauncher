import { useEffect, useState } from "react";
import { Copy, Minus, Square, X } from "@phosphor-icons/react";

type WindowAction = "minimize" | "maximize" | "close";

/**
 * Собственная шапка окна: системная рамка отключена (frame: false),
 * поэтому перетаскивание и кнопки окна живут в renderer.
 */
export default function TitleBar() {
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    if (!window.launcherAPI?.onWindowMaximized) return;
    return window.launcherAPI.onWindowMaximized(setMaximized);
  }, []);

  const run = (action: WindowAction) => {
    const api = window.launcherAPI;
    if (!api) return;

    if (action === "minimize") void api.minimizeWindow();
    if (action === "maximize") void api.toggleMaximizeWindow();
    if (action === "close") void api.closeWindow();
  };

  return (
    <header className="titlebar" onDoubleClick={() => run("maximize")}>
      <div className="titlebar__brand">
        <img className="titlebar__logo" src="./logo.png" alt="" aria-hidden="true" />
        <span className="titlebar__name">CTW</span>
        <span className="titlebar__divider" aria-hidden="true" />
        <span className="titlebar__tag">Create The World</span>
      </div>

      <div className="titlebar__controls">
        <button
          type="button"
          className="titlebar__button"
          aria-label="Свернуть"
          title="Свернуть"
          onClick={() => run("minimize")}
        >
          <Minus size={12} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="titlebar__button"
          aria-label={maximized ? "Восстановить" : "Развернуть"}
          title={maximized ? "Восстановить" : "Развернуть"}
          onClick={() => run("maximize")}
        >
          {maximized ? (
            <Copy size={11} aria-hidden="true" />
          ) : (
            <Square size={10} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          className="titlebar__button titlebar__button--close"
          aria-label="Свернуть в трей"
          title="Свернуть в трей"
          onClick={() => run("close")}
        >
          <X size={12} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
