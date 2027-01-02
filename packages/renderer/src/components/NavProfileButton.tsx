import { useLocation, useNavigate } from "react-router-dom";
import { Tooltip } from "@base-ui/react/tooltip";
import { UserCircle } from "@phosphor-icons/react";

export default function NavProfileButton() {
  const location = useLocation();
  const navigate = useNavigate();
  const active = location.pathname === "/profile";
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        type="button"
        className="launcher-icon-button launcher-icon-button--profile"
        aria-label="Профиль"
        aria-current={active ? "page" : undefined}
        onClick={() => navigate("/profile")}
      >
        <UserCircle size={18} aria-hidden="true" weight={active ? "fill" : "regular"} />
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner className="launcher-tooltip-positioner" side="top" sideOffset={8}>
          <Tooltip.Popup className="launcher-tooltip">Профиль CTW</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
