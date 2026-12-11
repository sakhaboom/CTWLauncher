import type { McCore } from "../config/launcherProperties";



export interface UserSettings {
  nickname: string;
  ram: number;
  disableDownload: boolean;
  windowWidth?: number;
  windowHeight?: number;
  fullscreen?: boolean;
  closeOnLaunch?: boolean;
  
  javaPath?: string;
  
  jvmArgs?: string;
}



export interface GameSpec extends UserSettings {
  
  mcVersion: string;
  loader: McCore;
  
  loaderVersion?: string;
}


export interface LauncherConfig {
  nickname: string;
  ram: number;
  disableDownload: boolean;
  id: string;
  loader: {
    type: McCore;
    version?: string;
  };
}
