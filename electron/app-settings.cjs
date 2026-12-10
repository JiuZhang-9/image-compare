const fs = require("node:fs");
const path = require("node:path");

const DEFAULT_SETTINGS = {
  launchAtLogin: false,
  closeToTray: false,
  autoCheckUpdates: true,
  uiScale: 100,
  windowBounds: null,
};

function clampScale(value) {
  if (!Number.isFinite(value)) {
    return DEFAULT_SETTINGS.uiScale;
  }

  return Math.min(110, Math.max(90, Math.round(value)));
}

function normalizeBounds(value) {
  if (!value || typeof value !== "object") {
    return null;
  }

  const width = Number(value.width);
  const height = Number(value.height);

  if (!Number.isFinite(width) || !Number.isFinite(height)) {
    return null;
  }

  if (width < 1000 || height < 650) {
    return null;
  }

  const bounds = {
    width: Math.round(width),
    height: Math.round(height),
    maximized: value.maximized === true,
  };

  if (Number.isFinite(value.x) && Number.isFinite(value.y)) {
    bounds.x = Math.round(value.x);
    bounds.y = Math.round(value.y);
  }

  return bounds;
}

function normalizeSettings(value) {
  const source = value && typeof value === "object" ? value : {};

  return {
    launchAtLogin:
      typeof source.launchAtLogin === "boolean"
        ? source.launchAtLogin
        : DEFAULT_SETTINGS.launchAtLogin,
    closeToTray:
      typeof source.closeToTray === "boolean"
        ? source.closeToTray
        : DEFAULT_SETTINGS.closeToTray,
    autoCheckUpdates:
      typeof source.autoCheckUpdates === "boolean"
        ? source.autoCheckUpdates
        : DEFAULT_SETTINGS.autoCheckUpdates,
    uiScale: clampScale(source.uiScale ?? DEFAULT_SETTINGS.uiScale),
    windowBounds: normalizeBounds(source.windowBounds),
  };
}

function settingsFile(app) {
  return path.join(app.getPath("userData"), "settings.json");
}

function readSettings(app) {
  try {
    const raw = fs.readFileSync(settingsFile(app), "utf8");
    return normalizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function writeSettings(app, current, patch) {
  const next = normalizeSettings({
    ...current,
    ...(patch && typeof patch === "object" ? patch : {}),
  });
  const target = settingsFile(app);
  const temporary = `${target}.tmp`;

  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(temporary, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  fs.renameSync(temporary, target);

  return next;
}

module.exports = {
  DEFAULT_SETTINGS,
  normalizeSettings,
  readSettings,
  writeSettings,
};
