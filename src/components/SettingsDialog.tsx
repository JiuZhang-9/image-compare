import { Monitor, Moon, Power, Sun, ZoomIn } from "lucide-react";
import type { ReactNode } from "react";
import type { AppPreferences } from "@/hooks/useAppPreferences";
import type { ThemePreference } from "@/types";
import { Button, Dialog, Kbd, SegmentedControl, Switch } from "@/ui";
import { useI18n } from "@/useI18n";

type Props = {
  open: boolean;
  onClose: () => void;
  preferences: AppPreferences;
};

function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-3 py-3">
      <div className="min-w-0">
        <p className="text-body font-medium text-app-text">{label}</p>
        {description ? (
          <p className="mt-0.5 text-caption text-app-muted">{description}</p>
        ) : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function ShortcutRow({ keys, label }: { keys: string[]; label: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <span className="text-caption text-app-muted">{label}</span>
      <span className="flex shrink-0 items-center gap-1">
        {keys.map((key) => (
          <Kbd key={key}>{key}</Kbd>
        ))}
      </span>
    </div>
  );
}

export function SettingsDialog({ open, onClose, preferences }: Props) {
  const { t } = useI18n();
  const { appSettings, updateAppSettings } = preferences;

  const themeOptions = [
    {
      value: "light" as ThemePreference,
      label: t("theme.light"),
      icon: <Sun size={14} aria-hidden="true" />,
    },
    {
      value: "dark" as ThemePreference,
      label: t("theme.dark"),
      icon: <Moon size={14} aria-hidden="true" />,
    },
    {
      value: "system" as ThemePreference,
      label: t("themeSystem"),
      icon: <Monitor size={14} aria-hidden="true" />,
    },
  ];

  const scaleOptions = ["90", "95", "100", "105", "110"].map((value) => ({
    value,
    label: `${value}%`,
  }));

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("settings")}
      description={t("settingsDescription")}
      closeLabel={t("close")}
      size="lg"
      testId="settings-dialog"
      footer={
        <Button variant="primary" onClick={onClose}>
          {t("settingsDone")}
        </Button>
      }
    >
      <div className="space-y-6">
        <section>
          <h3 className="mb-2 flex items-center gap-1.5 text-caption font-semibold text-app-subtle">
            <Monitor size={13} aria-hidden="true" />
            {t("settingsAppearance")}
          </h3>
          <div className="divide-y divide-app-border rounded-control border border-app-border bg-app-surface">
            <SettingRow label={t("settingsTheme")}>
              <SegmentedControl
                label={t("settingsTheme")}
                options={themeOptions}
                value={preferences.themePreference}
                onChange={preferences.setThemePreference}
              />
            </SettingRow>
            <SettingRow label={t("settingsMotion")} description={t("settingsMotionHint")}>
              <Switch
                checked={preferences.motion === "full"}
                onChange={(checked) =>
                  preferences.setMotion(checked ? "full" : "reduced")
                }
                label={t("settingsMotion")}
              />
            </SettingRow>
          </div>
        </section>

        <section>
          <h3 className="mb-2 flex items-center gap-1.5 text-caption font-semibold text-app-subtle">
            <Power size={13} aria-hidden="true" />
            {t("settingsStartup")}
          </h3>
          <div className="divide-y divide-app-border rounded-control border border-app-border bg-app-surface">
            <SettingRow label={t("settingsLaunchAtLogin")}>
              <Switch
                checked={appSettings.launchAtLogin}
                onChange={(checked) => void updateAppSettings({ launchAtLogin: checked })}
                label={t("settingsLaunchAtLogin")}
              />
            </SettingRow>
            <SettingRow
              label={t("settingsCloseToTray")}
              description={t("settingsCloseToTrayHint")}
            >
              <Switch
                checked={appSettings.closeToTray}
                onChange={(checked) => void updateAppSettings({ closeToTray: checked })}
                label={t("settingsCloseToTray")}
              />
            </SettingRow>
            <SettingRow label={`${t("settingsUiScale")} · 90%–110%`}>
              <SegmentedControl
                label={t("settingsUiScale")}
                options={scaleOptions}
                value={String(appSettings.uiScale)}
                onChange={(value) => void updateAppSettings({ uiScale: Number(value) })}
              />
            </SettingRow>
          </div>
        </section>

        <section>
          <h3 className="mb-2 flex items-center gap-1.5 text-caption font-semibold text-app-subtle">
            <ZoomIn size={13} aria-hidden="true" />
            {t("settingsShortcuts")}
          </h3>
          <div className="grid grid-cols-1 gap-x-6 gap-y-0.5 rounded-control border border-app-border bg-app-surface px-3 py-2 sm:grid-cols-2">
            <ShortcutRow keys={["Ctrl", "F"]} label={t("shortcutSearch")} />
            <ShortcutRow keys={["Ctrl", ","]} label={t("shortcutSettings")} />
            <ShortcutRow keys={["Ctrl", "B"]} label={t("shortcutSidebar")} />
            <ShortcutRow keys={["Ctrl", "Shift", "B"]} label={t("toggleInspector")} />
            <ShortcutRow keys={["1", "2", "3"]} label={t("shortcutViewModes")} />
            <ShortcutRow keys={["V"]} label={t("shortcutCompareDisplay")} />
            <ShortcutRow keys={["Tab"]} label={t("shortcutFileNames")} />
            <ShortcutRow
              keys={["C"]}
              label={`${t("cycleImageNext")} / ${t("exportSwap")}`}
            />
            <ShortcutRow keys={["Shift", "C"]} label={t("cycleImagePrevious")} />
            <ShortcutRow keys={["R"]} label={`${t("shortcutRotate")} 90°`} />
            <ShortcutRow keys={["Shift", "R"]} label={`${t("rotateClockwise")} 45°`} />
            <ShortcutRow keys={["Ctrl", "R"]} label={`${t("rotateClockwise")} 180°`} />
            <ShortcutRow
              keys={["Alt", "R"]}
              label={`${t("rotateCounterClockwise")} 90°`}
            />
            <ShortcutRow keys={["0"]} label={t("resetCurrent")} />
            <ShortcutRow keys={["Ctrl", "M"]} label={t("resetAll")} />
            <ShortcutRow keys={["Ctrl", "Z"]} label={t("shortcutUndoReset")} />
            <ShortcutRow keys={["Ctrl", "Q"]} label={t("zoomOut")} />
            <ShortcutRow keys={["Ctrl", "E"]} label={`${t("exportImage")} (A/B)`} />
            <ShortcutRow
              keys={["Ctrl", "Shift", "E"]}
              label={`${t("quickExportGif")} (A/B)`}
            />
            <ShortcutRow keys={["←", "→"]} label={t("shortcutSwitch")} />
          </div>
        </section>
      </div>
    </Dialog>
  );
}
