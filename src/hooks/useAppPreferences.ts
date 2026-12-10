import { useCallback, useEffect, useMemo, useState } from "react";
import type { AppSettings, MotionPreference, Theme, ThemePreference } from "@/types";

const THEME_KEY = "image-compare-theme";
const MOTION_KEY = "image-compare-motion";
const SETTINGS_KEY = "image-compare-settings";

const DEFAULT_APP_SETTINGS: AppSettings = {
  launchAtLogin: false,
  closeToTray: false,
  autoCheckUpdates: true,
  uiScale: 100,
};

function readThemePreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(THEME_KEY);

    if (saved === "light" || saved === "dark" || saved === "system") {
      return saved;
    }
  } catch {
    // Fall through to the dark default.
  }

  return "dark";
}

function readMotionPreference(): MotionPreference {
  try {
    return localStorage.getItem(MOTION_KEY) === "reduced" ? "reduced" : "full";
  } catch {
    return "full";
  }
}

function readLocalSettings(): AppSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}");
    return { ...DEFAULT_APP_SETTINGS, ...saved };
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

function writeLocalSettings(settings: AppSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be unavailable in restricted contexts.
  }
}

function prefersDark() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return true;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function useAppPreferences() {
  const [themePreference, setThemePreferenceState] =
    useState<ThemePreference>(readThemePreference);
  const [motion, setMotionState] = useState<MotionPreference>(readMotionPreference);
  const [systemDark, setSystemDark] = useState(prefersDark);
  const [appSettings, setAppSettings] = useState<AppSettings>(() =>
    typeof window !== "undefined" && window.electronAPI
      ? { ...DEFAULT_APP_SETTINGS }
      : readLocalSettings(),
  );

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      return;
    }

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setSystemDark(media.matches);
    media.addEventListener("change", onChange);

    return () => media.removeEventListener("change", onChange);
  }, []);

  const resolvedTheme: Theme =
    themePreference === "system" ? (systemDark ? "dark" : "light") : themePreference;

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;

    try {
      localStorage.setItem(THEME_KEY, themePreference);
    } catch {
      // Theme still applies for this session.
    }
  }, [resolvedTheme, themePreference]);

  useEffect(() => {
    document.documentElement.dataset.motion = motion;

    try {
      localStorage.setItem(MOTION_KEY, motion);
    } catch {
      // Motion still applies for this session.
    }
  }, [motion]);

  useEffect(() => {
    const api = window.electronAPI;

    if (!api) {
      return;
    }

    let cancelled = false;

    void api.settings.get().then((settings) => {
      if (!cancelled) {
        setAppSettings(settings);
        writeLocalSettings(settings);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (window.electronAPI) {
      return;
    }

    document.documentElement.style.setProperty("zoom", String(appSettings.uiScale / 100));
  }, [appSettings.uiScale]);

  const setThemePreference = useCallback((value: ThemePreference) => {
    setThemePreferenceState(value);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemePreferenceState(resolvedTheme === "dark" ? "light" : "dark");
  }, [resolvedTheme]);

  const setMotion = useCallback((value: MotionPreference) => {
    setMotionState(value);
  }, []);

  const updateAppSettings = useCallback(async (patch: Partial<AppSettings>) => {
    const api = window.electronAPI;

    if (!api) {
      setAppSettings((current) => {
        const next = { ...current, ...patch };
        writeLocalSettings(next);
        return next;
      });
      return;
    }

    const next = await api.settings.set(patch);
    setAppSettings(next);
    writeLocalSettings(next);
  }, []);

  return useMemo(
    () => ({
      themePreference,
      resolvedTheme,
      setThemePreference,
      toggleTheme,
      motion,
      setMotion,
      appSettings,
      updateAppSettings,
    }),
    [
      appSettings,
      motion,
      resolvedTheme,
      setMotion,
      setThemePreference,
      themePreference,
      toggleTheme,
      updateAppSettings,
    ],
  );
}

export type AppPreferences = ReturnType<typeof useAppPreferences>;
