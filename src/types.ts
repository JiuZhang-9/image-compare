export type Theme = "dark" | "light";

export type ThemePreference = Theme | "system";

export type MotionPreference = "full" | "reduced";

export type ViewMode = "single" | "compare" | "grid";

export type LocalImage = {
  id: string;
  name: string;
  url: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  size: number;
  path?: string;
  mimeType?: string;
  lastModified?: number;
  sourceFile?: Blob;
};

export type AppSettings = {
  launchAtLogin: boolean;
  closeToTray: boolean;
  autoCheckUpdates: boolean;
  uiScale: number;
};

export type AppInfo = {
  version: string;
  name: string;
  packaged: boolean;
  platform: string;
};

export type UpdaterStatus =
  | "idle"
  | "checking"
  | "available"
  | "not-available"
  | "downloading"
  | "downloaded"
  | "error"
  | "development"
  | "unavailable";

export type UpdaterState = {
  status: UpdaterStatus;
  version?: string;
  percent?: number;
  message?: string;
};
