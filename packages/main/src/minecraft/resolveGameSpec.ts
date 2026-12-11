import configService from "../services/configService";
import { requirePlayerName } from "../services/sessionService";
import type { GameProfile } from "./profileClient";
import type { GameSpec } from "../types/LauncherConfig";



export default function resolveGameSpec(profile: GameProfile): GameSpec {
  const user = configService.getAll();

  const nickname = requirePlayerName();

  const ram =
    typeof user.ram === "number" && user.ram > 0 ? user.ram : 2048;

  const disableDownload = user.disableDownload === true;

  return {
    mcVersion: profile.mcVersion,
    loader: profile.loader,
    loaderVersion: profile.loaderVersion.trim() || undefined,
    nickname,
    ram,
    disableDownload,
  };
}
