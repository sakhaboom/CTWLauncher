import { useLocation, useNavigate } from "react-router-dom";
import { Tooltip } from "@base-ui/react/tooltip";
import { Headset } from "@phosphor-icons/react";

export default function NavSupportButton() {
  const location = useLocation();
  const navigate = useNavigate();
  const active = location.pathname === "/support";
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        type="button"
        className="launcher-icon-button launcher-icon-button--support"
        aria-label="Поддержка"
        aria-current={active ? "page" : undefined}
        onClick={() => navigate("/support")}
      >
        <Headset size={18} aria-hidden="true" weight={active ? "fill" : "regular"} />
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner className="launcher-tooltip-positioner" side="top" sideOffset={8}>
          <Tooltip.Popup className="launcher-tooltip">Поддержка CTW</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
