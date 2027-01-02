import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Tooltip } from "@base-ui/react/tooltip";
import { FolderOpen } from "@phosphor-icons/react";
import type { LauncherInfo } from "@ctw/shared";
import InputText from "./inputText";
import ErrorToasts from "./ErrorToasts";
import DownloadBar from "./DownloadBar";
import LaunchButton from "./LaunchButton";
import SettingsToggleButton from "./SettingsToggleButton";
import NavModsButton from "./NavModsButton";
import NavProfileButton from "./NavProfileButton";
import NavSupportButton from "./NavSupportButton";
import InstallOverlay from "./InstallOverlay";

export default function Layout({
  configs,
  usingmem,
}: {
  configs: Record<string, unknown>;
  usingmem: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [info, setInfo] = useState<LauncherInfo | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (location.pathname === "/") return;
      navigate("/");
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [location.pathname, navigate]);

  useEffect(() => {
    if (!window.launcherAPI?.getLauncherInfo) return;
    window.launcherAPI
      .getLauncherInfo()
      .then(setInfo)
      .catch((error) => console.error("Не удалось получить данные сборки:", error));
  }, []);

  async function handleRunMinecraft(): Promise<void> {
    try {
      await window.launcherAPI.addToConfigs([
        { name: "ram", value: usingmem > 0 ? usingmem : 4096 },
      ]);
      await window.launcherAPI.runMinecraft();
    } catch (error) {
      console.log(error);
    }
  }

  const buildLabel = info
    ? [info.mcVersion, info.loader?.toUpperCase()].filter(Boolean).join(" · ")
    : "…";

  return (
    <>
      <ErrorToasts />
      <DownloadBar />
      <InstallOverlay />
      <div className="launcher-controls">
        <div className="launcher-meta">
          <span className="launcher-meta__label">Сборка</span>
          <span className="launcher-meta__value">{buildLabel}</span>
        </div>
        <InputText
          value={(configs["nickname"] as string) ?? "Steve"}
          inputRef={inputRef}
        />
        <div className="launcher-toolbar">
          <NavProfileButton />
          <NavSupportButton />
          <NavModsButton />
          <SettingsToggleButton />
          <Tooltip.Root>
            <Tooltip.Trigger
              type="button"
              title="Папка лаунчера"
              aria-label="Папка лаунчера"
              onClick={() => {
                void window.launcherAPI?.openLauncherDir();
              }}
              className="launcher-icon-button launcher-icon-button--folder"
            >
              <FolderOpen size={18} aria-hidden="true" />
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner className="launcher-tooltip-positioner" side="top" sideOffset={8}>
                <Tooltip.Popup className="launcher-tooltip">Папка лаунчера</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </div>
        <LaunchButton onClick={handleRunMinecraft} />
      </div>
    </>
  );
}
