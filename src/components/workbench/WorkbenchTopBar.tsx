import {
  Columns2,
  Grid2X2,
  Image as ImageIcon,
  Info,
  Moon,
  PanelLeft,
  PanelRight,
  Settings,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import logoImage from "@/assets/logo.png";
import type { Theme, ViewMode } from "@/types";
import { Button, FilePicker, IconButton, SegmentedControl } from "@/ui";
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
  onOpenSettings: () => void;
  onAbout: () => void;
};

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
  onOpenSettings,
  onAbout,
}: WorkbenchTopBarProps) {
  const { t, language, toggleLanguage } = useI18n();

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
    <header className="wb-topbar flex shrink-0 items-center gap-4 border-b border-app-border bg-app-surface px-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <img src={logoImage} alt="" className="size-7 shrink-0 rounded-sm" />
        <div className="flex min-w-0 items-baseline gap-2">
          <h1 className="truncate text-title font-semibold text-app-text">
            {t("appTitle")}
          </h1>
          <span className="shrink-0 text-caption text-app-muted">
            {imageCount} {t("imageUnit")}
          </span>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 justify-center">
        <SegmentedControl
          label={t("viewMode")}
          options={modeOptions}
          value={viewMode}
          onChange={onViewModeChange}
        />
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <FilePicker
          label={t("importImages")}
          onFiles={onFiles}
          variant="primary"
          size="md"
          leadingIcon={<Upload size={14} aria-hidden="true" />}
        >
          {t("importImages")}
        </FilePicker>
        <IconButton
          label={t("toggleLibrary")}
          shortcut="Ctrl+B"
          active={libraryOpen}
          onClick={onToggleLibrary}
        >
          <PanelLeft size={16} aria-hidden="true" />
        </IconButton>
        <IconButton
          label={t("toggleInspector")}
          shortcut="Ctrl+Shift+B"
          active={inspectorOpen}
          onClick={onToggleInspector}
        >
          <PanelRight size={16} aria-hidden="true" />
        </IconButton>
        <IconButton label={t("clearImages")} onClick={onClear} disabled={!hasImages}>
          <Trash2 size={16} aria-hidden="true" />
        </IconButton>
        <IconButton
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
          size="md"
          title={t("language")}
          aria-label={t("language")}
          onClick={toggleLanguage}
        >
          {language === "zh" ? "EN" : "中"}
        </Button>
        <IconButton label={t("settings")} shortcut="Ctrl+," onClick={onOpenSettings}>
          <Settings size={16} aria-hidden="true" />
        </IconButton>
        <IconButton label={t("aboutTitle")} onClick={onAbout}>
          <Info size={16} aria-hidden="true" />
        </IconButton>
      </div>
    </header>
  );
}
