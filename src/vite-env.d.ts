/// <reference types="vite/client" />

import type { AppInfo, AppSettings, UpdaterState } from "./types";

declare global {
  const __APP_VERSION__: string;

  interface Window {
    electronAPI?: {
      platform: string;
      app: {
        getInfo: () => Promise<AppInfo>;
        openExternal: (url: string) => Promise<boolean>;
        onOpenSettings: (callback: () => void) => () => void;
        onOpenAbout: (callback: () => void) => () => void;
      };
      settings: {
        get: () => Promise<AppSettings>;
        set: (patch: Partial<AppSettings>) => Promise<AppSettings>;
      };
      updater: {
        getState: () => Promise<UpdaterState>;
        check: () => Promise<UpdaterState>;
        download: () => Promise<boolean>;
        install: () => Promise<boolean>;
        onState: (callback: (state: UpdaterState) => void) => () => void;
      };
      export: {
        choosePath: (payload: {
          defaultName: string;
          filters?: Array<{ name: string; extensions: string[] }>;
        }) => Promise<string | null>;
        writeFile: (payload: {
          filePath: string;
          data: Uint8Array | ArrayBuffer;
        }) => Promise<string | null>;
      };
      window: {
        setFullscreen: (flag: boolean) => Promise<boolean>;
        onFullscreenChange: (callback: (fullscreen: boolean) => void) => () => void;
      };
      files: {
        getPathForFile: (file: File) => string;
        openPath: (filePath: string) => Promise<boolean>;
        showInFolder: (filePath: string) => Promise<boolean>;
        copyImage: (filePath: string) => Promise<boolean>;
      };
      clipboard: {
        writeText: (text: string) => Promise<boolean>;
        writeImage: (data: Uint8Array) => Promise<boolean>;
      };
    };
  }
}
