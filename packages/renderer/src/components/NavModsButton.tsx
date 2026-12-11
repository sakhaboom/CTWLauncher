import { useLocation, useNavigate } from "react-router-dom";
import { Tooltip } from "@base-ui/react/tooltip";
import { Package } from "@phosphor-icons/react";

export default function NavModsButton() {
  const location = useLocation();
  const navigate = useNavigate();
  const active = location.pathname === "/mods";

  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        type="button"
        className="launcher-icon-button launcher-icon-button--mods"
        aria-label="Моды сборки"
        aria-current={active ? "page" : undefined}
        onClick={() => navigate("/mods")}
      >
        <Package size={18} aria-hidden="true" weight={active ? "fill" : "regular"} />
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner className="launcher-tooltip-positioner" side="top" sideOffset={8}>
          <Tooltip.Popup className="launcher-tooltip">Моды сборки</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
