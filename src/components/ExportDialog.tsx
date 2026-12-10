import { Download, Film } from "lucide-react";
import type { ReactNode } from "react";
import type {
  AnimationAxis,
  AnimationFormat,
  ExportBackground,
  ExportLayout,
  ExportNamePosition,
} from "@/utils/exportComparison";
import { Button, Dialog, SegmentedControl, Switch } from "@/ui";
import { useI18n } from "@/useI18n";
import { ExportResult } from "./ExportResult";

export type ExportSettings = {
  layout: ExportLayout;
  background: ExportBackground;
  showNames: boolean;
  showBadges: boolean;
  namePosition: ExportNamePosition;
  dividerWidth: number;
  durationSeconds: number;
  format: AnimationFormat;
  animationAxis: AnimationAxis;
  fileName: string;
};

export const DEFAULT_EXPORT_SETTINGS: ExportSettings = {
  layout: "overlay",
  background: "black",
  showNames: true,
  showBadges: true,
  namePosition: "bottom",
  dividerWidth: 1,
  durationSeconds: 4,
  format: "mp4",
  animationAxis: "horizontal",
  fileName: "",
};

type Props = {
  open: boolean;
  settings: ExportSettings;
  onSettingsChange: (settings: ExportSettings) => void;
  onClose: () => void;
  onExportImage: (options: {
    layout: ExportLayout;
    background: ExportBackground;
    showNames: boolean;
    showBadges: boolean;
    namePosition: ExportNamePosition;
    fileName: string;
  }) => void;
  onExportVideo: (options: {
    background: ExportBackground;
    showNames: boolean;
    showBadges: boolean;
    namePosition: ExportNamePosition;
    format: AnimationFormat;
    durationSeconds: number;
    fileName: string;
  }) => void;
  busy: boolean;
  status: string;
  progress: number;
  savedPath: string;
  canOpenExport: boolean;
  onOpenSaved: () => void;
  onRevealSaved: () => void;
};

function SettingRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <span className="text-body text-app-text">{label}</span>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export function ExportDialog({
  open,
  settings,
  onSettingsChange,
  onClose,
  onExportImage,
  onExportVideo,
  busy,
  status,
  progress,
  savedPath,
  canOpenExport,
  onOpenSaved,
  onRevealSaved,
}: Props) {
  const { t } = useI18n();
  const updateSettings = (patch: Partial<ExportSettings>) =>
    onSettingsChange({ ...settings, ...patch });

  const layoutOptions = [
    { value: "side" as const, label: t("exportLayoutSide") },
    { value: "overlay" as const, label: t("exportLayoutOverlay") },
  ];
  const backgroundOptions = [
    { value: "black" as const, label: t("exportBackgroundBlack") },
    { value: "white" as const, label: t("exportBackgroundWhite") },
  ];
  const namePositionOptions = [
    { value: "bottom" as const, label: t("exportNameBottom") },
    { value: "top" as const, label: t("exportNameTop") },
  ];
  const dividerWidthOptions = ["1", "2", "4", "6"].map((value) => ({
    value,
    label: `${value}px`,
  }));
  const durationOptions = ["2", "4", "6", "8"].map((value) => ({
    value,
    label: `${value}s`,
  }));
  const formatOptions = [
    { value: "gif" as const, label: t("exportFormatGif") },
    { value: "mp4" as const, label: t("exportFormatMp4") },
    { value: "webm" as const, label: t("exportFormatWebm") },
  ];
  const animationAxisOptions = [
    { value: "horizontal" as const, label: t("exportAxisHorizontal") },
    { value: "vertical" as const, label: t("exportAxisVertical") },
  ];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("exportTitle")}
      closeLabel={t("close")}
      size="lg"
      testId="export-dialog"
      footer={
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          {t("settingsDone")}
        </Button>
      }
    >
      <div className="space-y-4">
        <div>
          <label
            className="block text-caption text-app-muted"
            htmlFor="export-file-name-input"
          >
            {t("exportFileName")}
          </label>
          <input
            id="export-file-name-input"
            type="text"
            value={settings.fileName}
            maxLength={120}
            placeholder={t("exportFileNamePlaceholder")}
            onChange={(event) => updateSettings({ fileName: event.target.value })}
            className="mt-1.5 w-full rounded-control border border-app-border bg-app-surface px-3 py-2 text-body text-app-text outline-none focus:border-app-accent"
          />
          <p className="mt-1 text-caption text-app-subtle">{t("exportFileNameHint")}</p>
        </div>

        <div className="divide-y divide-app-border rounded-control border border-app-border bg-app-surface px-3">
          <SettingRow label={t("exportLayout")}>
            <SegmentedControl
              label={t("exportLayout")}
              options={layoutOptions}
              value={settings.layout}
              onChange={(layout) => updateSettings({ layout })}
            />
          </SettingRow>
          <SettingRow label={t("exportBackground")}>
            <SegmentedControl
              label={t("exportBackground")}
              options={backgroundOptions}
              value={settings.background}
              onChange={(background) => updateSettings({ background })}
            />
          </SettingRow>
          <SettingRow label={t("exportShowNames")}>
            <Switch
              checked={settings.showNames}
              onChange={(showNames) => updateSettings({ showNames })}
              label={t("exportShowNames")}
            />
          </SettingRow>
          {settings.layout === "side" ? (
            <SettingRow label={t("exportNamePosition")}>
              <SegmentedControl
                label={t("exportNamePosition")}
                options={namePositionOptions}
                value={settings.namePosition}
                onChange={(namePosition) => updateSettings({ namePosition })}
              />
            </SettingRow>
          ) : null}
          <SettingRow label={t("exportShowBadges")}>
            <Switch
              checked={settings.showBadges}
              onChange={(showBadges) => updateSettings({ showBadges })}
              label={t("exportShowBadges")}
            />
          </SettingRow>
          <SettingRow label={t("exportDividerWidth")}>
            <SegmentedControl
              label={t("exportDividerWidth")}
              options={dividerWidthOptions}
              value={String(settings.dividerWidth)}
              onChange={(value) => updateSettings({ dividerWidth: Number(value) })}
            />
          </SettingRow>
          <SettingRow label={t("exportVideoDuration")}>
            <SegmentedControl
              label={t("exportVideoDuration")}
              options={durationOptions}
              value={String(settings.durationSeconds)}
              onChange={(value) => updateSettings({ durationSeconds: Number(value) })}
            />
          </SettingRow>
          <SettingRow label={t("exportVideoFormat")}>
            <SegmentedControl
              label={t("exportVideoFormat")}
              options={formatOptions}
              value={settings.format}
              onChange={(format) => updateSettings({ format })}
            />
          </SettingRow>
          <SettingRow label={t("exportAnimationAxis")}>
            <SegmentedControl
              label={t("exportAnimationAxis")}
              options={animationAxisOptions}
              value={settings.animationAxis}
              onChange={(animationAxis) => updateSettings({ animationAxis })}
            />
          </SettingRow>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            leadingIcon={<Download size={15} aria-hidden="true" />}
            disabled={busy}
            title={`${t("exportImage")} · Ctrl+E`}
            onClick={() =>
              onExportImage({
                layout: settings.layout,
                background: settings.background,
                showNames: settings.showNames,
                showBadges: settings.showBadges,
                namePosition: settings.namePosition,
                fileName: settings.fileName,
              })
            }
          >
            {t("exportImage")}
          </Button>
          <Button
            variant="secondary"
            leadingIcon={<Film size={15} aria-hidden="true" />}
            disabled={busy}
            onClick={() =>
              onExportVideo({
                background: settings.background,
                showNames: settings.showNames,
                showBadges: settings.showBadges,
                namePosition: settings.namePosition,
                format: settings.format,
                durationSeconds: settings.durationSeconds,
                fileName: settings.fileName,
              })
            }
          >
            {t("exportVideo")}
          </Button>
        </div>

        <p className="text-caption text-app-muted">{t("exportVideoHint")}</p>
        <p className="text-caption text-app-subtle">{t("exportShortcutHint")}</p>

        <p className="min-h-5 text-caption text-app-muted" aria-live="polite">
          {busy ? `${t("exporting")} ${Math.round(progress * 100)}%` : status}
        </p>

        {busy ? (
          <div className="h-1.5 overflow-hidden rounded-full bg-app-surface-2">
            <div
              className="h-full bg-app-accent transition-all duration-150"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
        ) : null}

        {savedPath && !busy ? (
          <ExportResult
            path={savedPath}
            canOpen={canOpenExport}
            onOpen={onOpenSaved}
            onReveal={onRevealSaved}
          />
        ) : null}
      </div>
    </Dialog>
  );
}
