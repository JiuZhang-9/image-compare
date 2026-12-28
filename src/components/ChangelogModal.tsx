import { ExternalLink } from "lucide-react";
import { CHANGELOG_URL, changelogForLanguage } from "@/config/app";
import { openExternalUrl } from "@/utils/openExternal";
import { Button, Dialog } from "@/ui";
import { useI18n } from "@/useI18n";

type Props = {
  onClose: () => void;
};

export default function ChangelogModal({ onClose }: Props) {
  const { t, language } = useI18n();
  const changelog = changelogForLanguage(language);

  return (
    <Dialog
      open
      onClose={onClose}
      title={t("aboutChangelog")}
      description={t("changelogSubtitle")}
      closeLabel={t("closeChangelog")}
      size="lg"
      testId="changelog-dialog"
      footer={
        <>
          <Button
            variant="ghost"
            leadingIcon={<ExternalLink size={14} aria-hidden="true" />}
            onClick={() => openExternalUrl(CHANGELOG_URL)}
          >
            {t("changelogOpenFull")}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            {t("settingsDone")}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {changelog.map((entry) => (
          <section
            key={entry.version}
            className="rounded-control border border-app-border bg-app-surface px-3 py-3"
          >
            <div className="flex items-baseline gap-2">
              <span className="text-body font-medium text-app-text">
                v{entry.version}
              </span>
              <span className="text-caption text-app-subtle">{entry.date}</span>
            </div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-caption leading-relaxed text-app-muted">
              {entry.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
