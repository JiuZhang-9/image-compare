import { useEffect, useRef, useState } from "react";
import { ExternalLink, FolderOpen, X } from "lucide-react";
import { Button, IconButton } from "@/ui";
import { useI18n } from "@/useI18n";

type Props = {
  path: string;
  canOpen: boolean;
  onOpen: () => void;
  onReveal: () => void;
  onDismiss?: () => void;
  compact?: boolean;
  autoCloseMs?: number;
  onAutoClose?: () => void;
};

export function ExportResult({
  path,
  canOpen,
  onOpen,
  onReveal,
  onDismiss,
  compact = false,
  autoCloseMs = 0,
  onAutoClose,
}: Props) {
  const { t } = useI18n();
  const [closeDelay, setCloseDelay] = useState(autoCloseMs);
  const [timerKey, setTimerKey] = useState(0);
  const onAutoCloseRef = useRef(onAutoClose);

  useEffect(() => {
    onAutoCloseRef.current = onAutoClose;
  }, [onAutoClose]);

  useEffect(() => {
    setCloseDelay(autoCloseMs);
    setTimerKey((key) => key + 1);
  }, [autoCloseMs, path]);

  useEffect(() => {
    if (closeDelay <= 0 || !onAutoCloseRef.current) {
      return;
    }

    const timer = window.setTimeout(() => {
      onAutoCloseRef.current?.();
    }, closeDelay);

    return () => window.clearTimeout(timer);
  }, [closeDelay, timerKey]);

  const delayClose = () => {
    if (!onAutoCloseRef.current) {
      return;
    }

    setCloseDelay(1000);
    setTimerKey((key) => key + 1);
  };

  return (
    <div
      className="rounded-control border border-app-border bg-app-surface-2 p-2.5"
      onClickCapture={delayClose}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <p className="text-caption font-medium text-app-text">{t("exportFileReady")}</p>
        {onDismiss ? (
          <IconButton
            size="sm"
            label={t("dismissNotice")}
            className="-my-1 -mr-1"
            onClick={onDismiss}
          >
            <X size={14} aria-hidden="true" />
          </IconButton>
        ) : null}
      </div>
      <code
        className="block max-h-16 select-all overflow-auto break-all rounded-xs bg-app-surface px-2 py-1.5 font-mono text-caption text-app-text"
        title={path}
      >
        {path}
      </code>
      {canOpen ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant="primary"
            leadingIcon={<ExternalLink size={13} aria-hidden="true" />}
            onClick={onOpen}
          >
            {t("openExportFile")}
          </Button>
          <Button
            size="sm"
            leadingIcon={<FolderOpen size={13} aria-hidden="true" />}
            onClick={onReveal}
          >
            {t("showExportInFolder")}
          </Button>
        </div>
      ) : null}
      {!compact && !canOpen ? (
        <p className="mt-1.5 text-caption text-app-subtle">{t("exportPathHint")}</p>
      ) : null}
      {autoCloseMs > 0 && onAutoClose ? (
        <div className="export-result-progress" aria-hidden="true">
          <div
            key={timerKey}
            className="export-result-progress-fill"
            style={{ animationDuration: `${closeDelay}ms` }}
          />
        </div>
      ) : null}
    </div>
  );
}
