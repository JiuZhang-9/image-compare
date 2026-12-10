import { Trash2, X } from "lucide-react";
import { IconButton, InspectorPairRow, InspectorRow, InspectorSection } from "@/ui";
import { cn } from "@/ui";
import type { ImageMetadata } from "@/hooks/useImageMetadata";
import type { LocalImage, ViewMode } from "@/types";
import {
  estimateDecodedBytes,
  formatFileSize,
  formatMegapixels,
  formatModifiedTime,
  formatSignedFileSize,
  getAspectRatio,
  getFolderPath,
  getImageFormat,
  getImageOrientation,
} from "@/utils/fileInfo";
import { useI18n } from "@/useI18n";

type InspectorProps = {
  images: LocalImage[];
  selectedImage: LocalImage | null;
  compareAImage: LocalImage | null;
  compareBImage: LocalImage | null;
  viewMode: ViewMode;
  zoom: number;
  comparePosition: number;
  compareAngle: number;
  onCompareAngleChange: (angle: number) => void;
  compareHelp: string;
  metadata: Record<string, ImageMetadata>;
  onDelete: (id: string) => void;
  open: boolean;
  onClose: () => void;
};

function dimensionsOf(
  image: LocalImage | null,
  metadata: Record<string, ImageMetadata>,
): string {
  if (!image) return "—";
  const info = metadata[image.id];
  return info ? `${info.width} × ${info.height}` : "—";
}

function aspectOf(image: LocalImage | null, metadata: Record<string, ImageMetadata>) {
  if (!image) return "—";
  const info = metadata[image.id];
  return info ? getAspectRatio(info.width, info.height) : "—";
}

function megapixelsOf(image: LocalImage | null, metadata: Record<string, ImageMetadata>) {
  if (!image) return "—";
  const info = metadata[image.id];
  return info ? formatMegapixels(info.width, info.height) : "—";
}

function memoryOf(image: LocalImage | null, metadata: Record<string, ImageMetadata>) {
  if (!image) return "—";
  const info = metadata[image.id];
  return info ? formatFileSize(estimateDecodedBytes(info.width, info.height)) : "—";
}

function orientationOf(
  image: LocalImage | null,
  metadata: Record<string, ImageMetadata>,
  labels: { landscape: string; portrait: string; square: string },
) {
  if (!image) return "—";
  const info = metadata[image.id];

  if (!info) return "—";

  const orientation = getImageOrientation(info.width, info.height);

  return orientation ? labels[orientation] : "—";
}

function positionOf(image: LocalImage | null, images: LocalImage[]) {
  if (!image) return "—";

  const index = images.findIndex((candidate) => candidate.id === image.id);

  return index >= 0 ? `${index + 1} / ${images.length}` : "—";
}

function PairRow({ role, image }: { role: "A" | "B"; image: LocalImage }) {
  return (
    <div className="flex h-8 items-center gap-2">
      <span
        className={cn(
          "grid size-5 shrink-0 place-items-center rounded-xs text-caption font-bold",
          role === "A"
            ? "bg-role-a text-role-a-contrast"
            : "bg-role-b text-role-b-contrast",
        )}
      >
        {role}
      </span>
      <span className="min-w-0 truncate text-body text-app-text" title={image.name}>
        {image.name}
      </span>
    </div>
  );
}

export function Inspector({
  images,
  selectedImage,
  compareAImage,
  compareBImage,
  viewMode,
  zoom,
  comparePosition,
  compareAngle,
  onCompareAngleChange,
  compareHelp,
  metadata,
  onDelete,
  open,
  onClose,
}: InspectorProps) {
  const { t, language } = useI18n();
  const active = viewMode === "compare" ? compareBImage : selectedImage;
  const totalSize = images.reduce((total, image) => total + image.size, 0);
  const modeLabel =
    viewMode === "compare"
      ? t("compare")
      : viewMode === "single"
        ? t("single")
        : t("grid");
  const hint =
    viewMode === "compare"
      ? compareHelp || t("compareHint")
      : viewMode === "single"
        ? t("singleHint")
        : t("gridHint");
  const orientationLabels = {
    landscape: t("landscape"),
    portrait: t("portrait"),
    square: t("square"),
  };
  const infoA = compareAImage ? metadata[compareAImage.id] : undefined;
  const infoB = active ? metadata[active.id] : undefined;
  const dimensionsComparable = Boolean(infoA && infoB);
  const sameDimensions = Boolean(
    infoA && infoB && infoA.width === infoB.width && infoA.height === infoB.height,
  );
  const comparePair = viewMode === "compare" && compareAImage && active;

  return (
    <aside
      className="wb-inspector shrink-0 overflow-hidden bg-app-surface"
      style={{ width: open ? "var(--layout-inspector)" : "0px", opacity: open ? 1 : 0 }}
      aria-label={t("inspector")}
      aria-hidden={!open}
      inert={!open}
      data-testid="inspector"
      data-open={open ? "true" : "false"}
    >
      <div className="wb-inspector-content ui-scrollbar flex h-full shrink-0 flex-col overflow-y-auto border-l border-app-border">
        <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-app-border px-4">
          <h2 className="truncate text-title font-semibold text-app-text">
            {viewMode === "compare" ? t("compare") : t("image")}
          </h2>
          <div className="flex shrink-0 items-center gap-1">
            {active ? (
              <IconButton
                size="sm"
                label={t("delete")}
                onClick={() => onDelete(active.id)}
              >
                <Trash2 size={15} aria-hidden="true" />
              </IconButton>
            ) : null}
            <IconButton
              size="sm"
              label={t("closeInspector")}
              shortcut="Ctrl+Shift+B"
              onClick={onClose}
            >
              <X size={15} aria-hidden="true" />
            </IconButton>
          </div>
        </div>

        {viewMode === "compare" && compareAImage && compareBImage ? (
          <InspectorSection>
            <PairRow role="A" image={compareAImage} />
            <PairRow role="B" image={compareBImage} />
          </InspectorSection>
        ) : active ? (
          <InspectorSection>
            <div className="flex h-8 items-center">
              <span
                className="min-w-0 truncate text-body text-app-text"
                title={active.name}
              >
                {active.name}
              </span>
            </div>
          </InspectorSection>
        ) : null}

        {comparePair ? (
          <InspectorSection title={t("compare")}>
            <InspectorRow
              label={t("splitPosition")}
              value={`${Math.round(comparePosition)}%`}
            />
            <div className="py-1">
              <div className="flex items-center justify-between gap-3">
                <span className="text-caption text-app-muted">{t("dividerAngle")}</span>
                <span className="text-body text-app-text tabular-nums">
                  {Math.round(compareAngle)}°
                </span>
              </div>
              <input
                type="range"
                min={-90}
                max={90}
                step={1}
                value={Math.round(compareAngle)}
                aria-label={t("dividerAngle")}
                onChange={(event) => onCompareAngleChange(Number(event.target.value))}
                className="mt-2 w-full accent-app-accent"
              />
            </div>
            <InspectorRow
              label={t("compareMatch")}
              value={
                dimensionsComparable
                  ? sameDimensions
                    ? t("matchYes")
                    : t("matchNo")
                  : "—"
              }
            />
            <InspectorRow
              label={t("compareSizeDelta")}
              value={formatSignedFileSize(compareAImage.size - active.size)}
            />
          </InspectorSection>
        ) : null}

        {comparePair ? (
          <InspectorSection title={t("file")}>
            <InspectorPairRow
              label={t("dimensions")}
              a={dimensionsOf(compareAImage, metadata)}
              b={dimensionsOf(active, metadata)}
            />
            <InspectorPairRow
              label={t("aspectRatio")}
              a={aspectOf(compareAImage, metadata)}
              b={aspectOf(active, metadata)}
            />
            <InspectorPairRow
              label={t("megapixels")}
              a={megapixelsOf(compareAImage, metadata)}
              b={megapixelsOf(active, metadata)}
            />
            <InspectorPairRow
              label={t("format")}
              a={getImageFormat(compareAImage.name)}
              b={getImageFormat(active.name)}
            />
            <InspectorPairRow
              label={t("fileSize")}
              a={formatFileSize(compareAImage.size)}
              b={formatFileSize(active.size)}
            />
            <InspectorPairRow
              label={t("estimatedMemory")}
              a={memoryOf(compareAImage, metadata)}
              b={memoryOf(active, metadata)}
            />
            <InspectorPairRow
              label={t("modifiedTime")}
              a={formatModifiedTime(compareAImage.lastModified, language)}
              b={formatModifiedTime(active.lastModified, language)}
            />
            <InspectorPairRow
              label={t("mimeType")}
              a={compareAImage.mimeType ?? "—"}
              b={active.mimeType ?? "—"}
            />
            <InspectorPairRow
              label={t("folder")}
              a={getFolderPath(compareAImage.path)}
              b={getFolderPath(active.path)}
              title={active.path}
            />
            <InspectorPairRow
              label={t("imageIndex")}
              a={positionOf(compareAImage, images)}
              b={positionOf(active, images)}
            />
          </InspectorSection>
        ) : active ? (
          <InspectorSection title={t("file")}>
            <InspectorRow
              label={t("dimensions")}
              value={dimensionsOf(active, metadata)}
            />
            <InspectorRow label={t("aspectRatio")} value={aspectOf(active, metadata)} />
            <InspectorRow
              label={t("megapixels")}
              value={megapixelsOf(active, metadata)}
            />
            <InspectorRow
              label={t("orientation")}
              value={orientationOf(active, metadata, orientationLabels)}
            />
            <InspectorRow label={t("format")} value={getImageFormat(active.name)} />
            <InspectorRow label={t("fileSize")} value={formatFileSize(active.size)} />
            <InspectorRow
              label={t("estimatedMemory")}
              value={memoryOf(active, metadata)}
            />
            <InspectorRow
              label={t("modifiedTime")}
              value={formatModifiedTime(active.lastModified, language)}
            />
            <InspectorRow label={t("mimeType")} value={active.mimeType ?? "—"} />
            <InspectorRow
              label={t("folder")}
              value={getFolderPath(active.path)}
              title={active.path}
            />
            <InspectorRow label={t("imageIndex")} value={positionOf(active, images)} />
          </InspectorSection>
        ) : null}

        <InspectorSection title={t("other")}>
          <InspectorRow label={t("currentView")} value={modeLabel} />
          <InspectorRow
            label={t("zoomLabel")}
            value={viewMode === "single" ? `${zoom}%` : "—"}
          />
          <InspectorRow label={t("imageCount")} value={`${images.length}`} />
          <InspectorRow label={t("totalSize")} value={formatFileSize(totalSize)} />
        </InspectorSection>

        <p className="px-4 py-3 text-caption leading-relaxed text-app-subtle">{hint}</p>
      </div>
    </aside>
  );
}
