import { useEffect, useRef, useState } from "react";
import type { LocalImage } from "@/types";
import { isInvalidImageName, splitImageFileName } from "@/utils/fileInfo";
import { Button, Dialog } from "@/ui";
import { useI18n } from "@/useI18n";

type Props = {
  image: LocalImage | null;
  onClose: () => void;
  onRename: (imageId: string, name: string) => void;
};

export function RenameDialog({ image, onClose, onRename }: Props) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [stem, setStem] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!image) {
      return;
    }

    setStem(splitImageFileName(image.name).stem);
    setError("");

    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [image]);

  if (!image) {
    return null;
  }

  const { extension } = splitImageFileName(image.name);

  function submit() {
    const nextStem = stem.trim();

    if (!nextStem) {
      setError(t("renameEmptyError"));
      return;
    }

    if (isInvalidImageName(nextStem)) {
      setError(t("renameInvalidError"));
      return;
    }

    onRename(image!.id, `${nextStem}${extension}`);
    onClose();
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={t("renameTitle")}
      description={t("renameDescription")}
      closeLabel={t("close")}
      testId="rename-dialog"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button variant="primary" onClick={submit}>
            {t("renameConfirm")}
          </Button>
        </>
      }
    >
      <label className="block text-caption text-app-muted" htmlFor="rename-image-input">
        {t("renameLabel")}
      </label>
      <div className="mt-1.5 flex items-stretch overflow-hidden rounded-control border border-app-border bg-app-surface focus-within:border-app-accent">
        <input
          ref={inputRef}
          id="rename-image-input"
          value={stem}
          maxLength={180}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "rename-image-error" : undefined}
          className="min-w-0 flex-1 bg-transparent px-3 py-2 text-body text-app-text outline-none"
          onChange={(event) => {
            setStem(event.target.value);
            setError("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          }}
        />
        {extension ? (
          <span className="flex items-center border-l border-app-border bg-app-surface-2 px-3 text-body text-app-muted">
            {extension}
          </span>
        ) : null}
      </div>
      {error ? (
        <p id="rename-image-error" className="mt-2 text-caption text-app-danger">
          {error}
        </p>
      ) : null}
    </Dialog>
  );
}
