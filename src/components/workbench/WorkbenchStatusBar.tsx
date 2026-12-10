import { StatusItem } from "@/ui";
import type { ImageMetadata } from "@/hooks/useImageMetadata";
import type { LocalImage, ViewMode } from "@/types";
import { formatFileSize, getAspectRatio } from "@/utils/fileInfo";
import { useI18n } from "@/useI18n";

type WorkbenchStatusBarProps = {
  imageCount: number;
  totalSize: number;
  viewMode: ViewMode;
  zoom: number;
  selectedImage: LocalImage | null;
  compareBImage: LocalImage | null;
  metadata: Record<string, ImageMetadata>;
};

function dimensionsOf(
  image: LocalImage | null,
  metadata: Record<string, ImageMetadata>,
): string {
  if (!image) return "—";
  const info = metadata[image.id];
  return info
    ? `${info.width} × ${info.height} · ${getAspectRatio(info.width, info.height)}`
    : "—";
}

export function WorkbenchStatusBar({
  imageCount,
  totalSize,
  viewMode,
  zoom,
  selectedImage,
  compareBImage,
  metadata,
}: WorkbenchStatusBarProps) {
  const { t } = useI18n();
  const active = viewMode === "compare" ? compareBImage : selectedImage;
  const modeLabel =
    viewMode === "compare"
      ? t("compare")
      : viewMode === "single"
        ? t("single")
        : t("grid");

  return (
    <footer
      className="wb-status flex shrink-0 items-center justify-between gap-4 border-t border-app-border bg-app-surface px-4 text-caption"
      data-testid="statusbar"
    >
      <div className="flex min-w-0 items-center gap-3">
        <StatusItem value={`${imageCount} ${t("imageUnit")}`} />
        <span className="text-app-border" aria-hidden="true">
          |
        </span>
        <StatusItem value={formatFileSize(totalSize)} />
      </div>

      <div className="flex min-w-0 items-center gap-3">
        <StatusItem value={modeLabel} />
        <StatusItem
          value={viewMode === "single" ? `${zoom}%` : "—"}
          title={t("zoomLabel")}
        />
        <StatusItem
          value={dimensionsOf(active, metadata)}
          className="max-w-40 truncate"
        />
      </div>
    </footer>
  );
}
