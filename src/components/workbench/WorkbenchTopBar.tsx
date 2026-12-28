import {
  Columns2,
  Download,
  Grid2X2,
  Image as ImageIcon,
  Info,
  Maximize2,
  Minimize2,
  Moon,
  PanelLeft,
  PanelRight,
  Settings,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import type { Theme, ViewMode } from "@/types";
import { Button, FilePicker, IconButton, cn } from "@/ui";
import { useI18n } from "@/useI18n";

type WorkbenchTopBarProps = {
  theme: Theme;
  viewMode: ViewMode;
  imageCount: number;
  hasImages: boolean;
  onViewModeChange: (mode: ViewMode) => void;
  onToggleTheme: () => void;
  onFiles: (files: FileList) => void;
  onClear: () => void;
  libraryOpen: boolean;
  onToggleLibrary: () => void;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenSettings: () => void;
  onAbout: () => void;
  onExport?: () => void;
  exportDisabled?: boolean;
};

function BrandMark() {
  return (
    <svg
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden="true"
      className="size-5 shrink-0 text-app-accent"
    >
      <rect x="1.5" y="1.5" width="9" height="15" />
      <path d="M7.5 1.5h9v15h-9" />
      <path d="M9 1.5v15" />
    </svg>
  );
}

export function WorkbenchTopBar({
  theme,
  viewMode,
  imageCount,
  hasImages,
  onViewModeChange,
  onToggleTheme,
  onFiles,
  onClear,
  libraryOpen,
  onToggleLibrary,
  inspectorOpen,
  onToggleInspector,
  fullscreen,
  onToggleFullscreen,
  onOpenSettings,
  onAbout,
  onExport,
  exportDisabled = false,
}: WorkbenchTopBarProps) {
  const { t, language, toggleLanguage } = useI18n();
  const version = typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "";

  const modeOptions = [
    {
      value: "single" as const,
      label: t("single"),
      shortcut: "1",
      icon: <ImageIcon size={14} aria-hidden="true" />,
    },
    {
      value: "compare" as const,
      label: t("compare"),
      shortcut: "2",
      icon: <Columns2 size={14} aria-hidden="true" />,
    },
    {
      value: "grid" as const,
      label: t("grid"),
      shortcut: "3",
      icon: <Grid2X2 size={14} aria-hidden="true" />,
    },
  ];

  return (
    <header className="wb-topbar flex shrink-0 items-center gap-3 border-b border-app-border bg-app-surface px-3">
      <div className="flex min-w-0 items-center gap-2">
        <BrandMark />
        <div className="flex min-w-0 items-baseline gap-2">
          <h1 className="truncate text-ui-md font-semibold text-app-text">
            {t("appTitle")}
          </h1>
          {version ? (
            <span
              className="shrink-0 font-mono text-caption text-app-subtle tabular-nums"
              title={`${t("aboutVersion")} ${version}`}
            >
              v{version}
            </span>
          ) : null}
          <span className="shrink-0 text-caption text-app-muted">
            {imageCount} {t("imageUnit")}
          </span>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 justify-center">
        <div
          role="group"
          aria-label={t("viewMode")}
          className="flex h-full items-stretch"
        >
          {modeOptions.map((option) => {
            const active = option.value === viewMode;

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                title={`${option.label} · ${option.shortcut}`}
                onClick={() => onViewModeChange(option.value)}
                className={cn(
                  "relative inline-flex items-center gap-1.5 px-3 text-ui-md transition-colors duration-150",
                  active
                    ? "font-medium text-app-text"
                    : "text-app-muted hover:text-app-text",
                )}
              >
                {option.icon}
                <span>{option.label}</span>
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0 h-0.5 bg-app-accent"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <FilePicker
          label={t("importImages")}
          onFiles={onFiles}
          variant="primary"
          size="md"
          className="rounded-full px-3"
          leadingIcon={<Upload size={13} aria-hidden="true" />}
        >
          {t("importImages")}
        </FilePicker>
        <IconButton
          className="size-7"
          label={t("toggleLibrary")}
          shortcut="Ctrl+B"
          active={libraryOpen}
          onClick={onToggleLibrary}
        >
          <PanelLeft size={16} aria-hidden="true" />
        </IconButton>
        <IconButton
          className="size-7"
          label={t("toggleInspector")}
          shortcut="Ctrl+Shift+B"
          active={inspectorOpen}
          onClick={onToggleInspector}
        >
          <PanelRight size={16} aria-hidden="true" />
        </IconButton>
        <IconButton
          className="size-7"
          label={t("fullscreen")}
          shortcut="F11"
          active={fullscreen}
          onClick={onToggleFullscreen}
        >
          {fullscreen ? (
            <Minimize2 size={16} aria-hidden="true" />
          ) : (
            <Maximize2 size={16} aria-hidden="true" />
          )}
        </IconButton>
        <IconButton
          className="size-7"
          label={t("clearImages")}
          onClick={onClear}
          disabled={!hasImages}
        >
          <Trash2 size={16} aria-hidden="true" />
        </IconButton>
        <IconButton
          className="size-7"
          label={theme === "dark" ? t("switchToLight") : t("switchToDark")}
          onClick={onToggleTheme}
        >
          {theme === "dark" ? (
            <Sun size={16} aria-hidden="true" />
          ) : (
            <Moon size={16} aria-hidden="true" />
          )}
        </IconButton>
        <Button
          variant="ghost"
          size="sm"
          className="px-1.5 text-caption font-semibold tracking-wide"
          title={t("language")}
          aria-label={t("language")}
          onClick={toggleLanguage}
        >
          {language === "zh" ? "EN" : "中"}
        </Button>
        <IconButton
          className="size-7"
          label={t("settings")}
          shortcut="Ctrl+,"
          onClick={onOpenSettings}
        >
          <Settings size={16} aria-hidden="true" />
        </IconButton>
        <IconButton className="size-7" label={t("aboutTitle")} onClick={onAbout}>
          <Info size={16} aria-hidden="true" />
        </IconButton>
        <span className="mx-1 h-4 w-px bg-app-border" aria-hidden="true" />
        <Button
          variant="ghost"
          size="sm"
          leadingIcon={<Download size={13} aria-hidden="true" />}
          title={`${t("exportImage")} · Ctrl+E`}
          aria-label={t("exportShort")}
          onClick={onExport}
          disabled={exportDisabled || !hasImages}
        >
          {t("exportShort")}
        </Button>
      </div>
    </header>
  );
}
