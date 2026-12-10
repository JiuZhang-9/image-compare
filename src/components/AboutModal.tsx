import { Code2, Download, ExternalLink, RefreshCw, Rocket } from "lucide-react";
import logoImage from "@/assets/logo.png";
import { changelogForLanguage, REPO_URL, RELEASES_URL, TECH_STACK } from "@/config/app";
import type { AppPreferences } from "@/hooks/useAppPreferences";
import type { AutoUpdater } from "@/hooks/useAutoUpdater";
import type { UpdaterState } from "@/types";
import { Button, Dialog, Switch } from "@/ui";
import { useI18n } from "@/useI18n";

type Props = {
  onClose: () => void;
  preferences: AppPreferences;
  updater: AutoUpdater;
};

function openExternal(url: string) {
  if (window.electronAPI) {
    void window.electronAPI.app.openExternal(url);
    return;
  }

  window.open(url, "_blank", "noopener,noreferrer");
}

function updateMessage(state: UpdaterState) {
  switch (state.status) {
    case "checking":
      return "checking";
    case "available":
      return "available";
    case "not-available":
      return "not-available";
    case "downloading":
      return "downloading";
    case "downloaded":
      return "downloaded";
    case "error":
      return "error";
    case "development":
      return "development";
    case "unavailable":
      return "unavailable";
    default:
      return "idle";
  }
}

export default function AboutModal({ onClose, preferences, updater }: Props) {
  const { t, language } = useI18n();
  const { appSettings, updateAppSettings } = preferences;
  const { state, info } = updater;
  const status = updateMessage(state);
  const version = info.version;
  const changelog = changelogForLanguage(language);
  const busy = state.status === "checking" || state.status === "downloading";

  return (
    <Dialog
      open
      onClose={onClose}
      title={t("aboutTitle")}
      description={t("aboutSubtitle")}
      closeLabel={t("closeAbout")}
      size="lg"
      testId="about-dialog"
      footer={
        <Button variant="secondary" onClick={onClose}>
          {t("settingsDone")}
        </Button>
      }
    >
      <div className="space-y-5">
        <section className="flex items-start gap-3">
          <img
            src={logoImage}
            alt=""
            className="size-12 shrink-0 rounded-control border border-app-border"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <h3 className="text-title font-semibold text-app-text">{t("appTitle")}</h3>
              <span className="text-caption text-app-muted">
                {t("aboutVersion")} {version}
              </span>
            </div>
            <p className="mt-1 text-body leading-relaxed text-app-muted">
              {t("aboutDescription")}
            </p>
          </div>
        </section>

        <section className="rounded-control border border-app-border bg-app-surface">
          <header className="flex items-center gap-2 border-b border-app-border px-3 py-2 text-caption font-semibold text-app-subtle">
            <RefreshCw size={13} aria-hidden="true" />
            {t("aboutUpdates")}
          </header>
          <div className="space-y-3 px-3 py-3">
            <div className="flex items-center justify-between gap-4">
              <span className="text-body text-app-text">{t("autoCheckUpdates")}</span>
              <Switch
                checked={appSettings.autoCheckUpdates}
                onChange={(checked) =>
                  void updateAppSettings({ autoCheckUpdates: checked })
                }
                label={t("autoCheckUpdates")}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                leadingIcon={<RefreshCw size={14} aria-hidden="true" />}
                onClick={() => void updater.check()}
                disabled={busy}
              >
                {status === "checking" ? t("checkingForUpdates") : t("checkForUpdates")}
              </Button>

              {state.status === "available" ? (
                <Button
                  size="sm"
                  variant="primary"
                  leadingIcon={<Download size={14} aria-hidden="true" />}
                  onClick={() => void updater.download()}
                >
                  {t("downloadUpdate")}
                </Button>
              ) : null}

              {state.status === "downloaded" ? (
                <Button
                  size="sm"
                  variant="primary"
                  leadingIcon={<Rocket size={14} aria-hidden="true" />}
                  onClick={() => void updater.install()}
                >
                  {t("installUpdate")}
                </Button>
              ) : null}

              {state.status === "error" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  leadingIcon={<ExternalLink size={14} aria-hidden="true" />}
                  onClick={() => openExternal(RELEASES_URL)}
                >
                  {t("openReleases")}
                </Button>
              ) : null}
            </div>

            <p className="text-caption text-app-muted" aria-live="polite">
              {status === "idle" && t("updateIdle")}
              {status === "checking" && t("checkingForUpdates")}
              {status === "available" && `${t("updateAvailable")}: v${state.version}`}
              {status === "not-available" && t("updateNotAvailable")}
              {status === "downloading" &&
                `${t("downloadingUpdate")} ${state.percent ?? 0}%`}
              {status === "downloaded" && `${t("updateDownloaded")} · v${state.version}`}
              {status === "error" &&
                `${t("updateError")}${state.message ? `: ${state.message}` : ""}`}
              {status === "development" && t("updateDev")}
              {status === "unavailable" && t("updateUnavailable")}
            </p>

            {state.status === "downloading" ? (
              <div className="h-1.5 overflow-hidden rounded-full bg-app-surface-2">
                <div
                  className="h-full bg-app-accent transition-all duration-150"
                  style={{ width: `${Math.min(100, state.percent ?? 0)}%` }}
                />
              </div>
            ) : null}
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-caption font-semibold text-app-subtle">
            {t("aboutRepo")}
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              leadingIcon={<Code2 size={14} aria-hidden="true" />}
              onClick={() => openExternal(REPO_URL)}
            >
              {t("aboutOpenRepo")}
              <ExternalLink size={13} aria-hidden="true" />
            </Button>
            <Button size="sm" variant="ghost" onClick={() => openExternal(RELEASES_URL)}>
              Releases
            </Button>
            <span className="text-caption text-app-subtle">{t("aboutLicense")}: MIT</span>
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-caption font-semibold text-app-subtle">
            {t("aboutChangelog")}
          </h3>
          <div className="space-y-3 rounded-control border border-app-border bg-app-surface px-3 py-3">
            {changelog.map((entry) => (
              <div key={entry.version}>
                <div className="flex items-baseline gap-2">
                  <span className="text-body font-medium text-app-text">
                    v{entry.version}
                  </span>
                  <span className="text-caption text-app-subtle">{entry.date}</span>
                </div>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-caption leading-relaxed text-app-muted">
                  {entry.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-caption font-semibold text-app-subtle">
            {t("aboutTechStack")}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {TECH_STACK.map((item) => (
              <span
                key={item}
                className="rounded-xs bg-app-surface-2 px-2 py-1 text-caption text-app-muted"
              >
                {item}
              </span>
            ))}
          </div>
        </section>

        <section>
          <h3 className="mb-1 text-caption font-semibold text-app-subtle">
            {t("aboutUserGuide")}
          </h3>
          <p className="text-caption leading-relaxed text-app-muted">
            {t("aboutUserGuideText")}
          </p>
        </section>

        <section>
          <h3 className="mb-1 text-caption font-semibold text-app-subtle">
            {t("aboutDisclaimer")}
          </h3>
          <p className="text-caption leading-relaxed text-app-muted">
            {t("aboutDisclaimerText")}
          </p>
        </section>
      </div>
    </Dialog>
  );
}
