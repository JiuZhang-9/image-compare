import { useState } from "react";
import {
  Code2,
  Download,
  ExternalLink,
  RefreshCw,
  Rocket,
  ScrollText,
} from "lucide-react";
import logoImage from "@/assets/logo.png";
import { REPO_URL, RELEASES_URL, TECH_STACK } from "@/config/app";
import type { AppPreferences } from "@/hooks/useAppPreferences";
import type { AutoUpdater } from "@/hooks/useAutoUpdater";
import type { UpdaterState } from "@/types";
import { openExternalUrl } from "@/utils/openExternal";
import { Button, Dialog, Switch } from "@/ui";
import { useI18n } from "@/useI18n";
import ChangelogModal from "./ChangelogModal";

type Props = {
  onClose: () => void;
  preferences: AppPreferences;
  updater: AutoUpdater;
};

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

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <span className="shrink-0 text-body text-app-muted">{label}</span>
      <span className="min-w-0 truncate text-body text-app-text">{value}</span>
    </div>
  );
}

function SectionTitle({ children }: { children: string }) {
  return <h3 className="mb-2 text-caption font-semibold text-app-subtle">{children}</h3>;
}

export default function AboutModal({ onClose, preferences, updater }: Props) {
  const { t } = useI18n();
  const { appSettings, updateAppSettings } = preferences;
  const { state, info } = updater;
  const [view, setView] = useState<"about" | "changelog">("about");
  const status = updateMessage(state);
  const version = info.version;
  const busy = state.status === "checking" || state.status === "downloading";

  if (view === "changelog") {
    return <ChangelogModal onClose={() => setView("about")} />;
  }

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
      <div className="space-y-4">
        <section className="flex items-start gap-3">
          <img
            src={logoImage}
            alt=""
            className="size-14 shrink-0 rounded-control border border-app-border"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-title font-semibold text-app-text">{t("appTitle")}</h3>
              <span className="rounded-xs bg-app-surface-2 px-1.5 py-0.5 font-mono text-caption text-app-muted">
                v{version}
              </span>
            </div>
            <p className="mt-1 text-body leading-relaxed text-app-muted">
              {t("aboutDescription")}
            </p>
          </div>
        </section>

        <section className="rounded-control border border-app-border bg-app-surface">
          <header className="flex items-center gap-2 border-b border-app-border px-3 py-2 text-caption font-semibold text-app-subtle">
            {t("aboutSoftware")}
          </header>
          <div className="divide-y divide-app-border px-3">
            <InfoRow label={t("aboutAppName")} value={t("appTitle")} />
            <InfoRow label={t("aboutVersion")} value={version} />
            <InfoRow label={t("aboutLicense")} value="MIT" />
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
                  onClick={() => openExternalUrl(RELEASES_URL)}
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
          <SectionTitle>{t("aboutLinks")}</SectionTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              leadingIcon={<Code2 size={14} aria-hidden="true" />}
              onClick={() => openExternalUrl(REPO_URL)}
            >
              {t("aboutOpenRepo")}
              <ExternalLink size={13} aria-hidden="true" />
            </Button>
            <Button
              size="sm"
              variant="secondary"
              leadingIcon={<ScrollText size={14} aria-hidden="true" />}
              onClick={() => setView("changelog")}
            >
              {t("aboutChangelogButton")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => openExternalUrl(RELEASES_URL)}
            >
              {t("openReleases")}
            </Button>
          </div>
        </section>

        <section>
          <SectionTitle>{t("aboutFeatures")}</SectionTitle>
          <ul className="list-disc space-y-1 pl-4 text-body leading-relaxed text-app-muted">
            <li>{t("aboutFeatureSingle")}</li>
            <li>{t("aboutFeatureCompare")}</li>
            <li>{t("aboutFeatureLocal")}</li>
          </ul>
        </section>

        <section>
          <SectionTitle>{t("aboutTechStack")}</SectionTitle>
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
          <SectionTitle>{t("aboutUserGuide")}</SectionTitle>
          <p className="text-caption leading-relaxed text-app-muted">
            {t("aboutUserGuideText")}
          </p>
        </section>

        <section>
          <SectionTitle>{t("aboutDisclaimer")}</SectionTitle>
          <p className="text-caption leading-relaxed text-app-muted">
            {t("aboutDisclaimerText")}
          </p>
        </section>
      </div>
    </Dialog>
  );
}
