import type { ImageMetadata } from "@/hooks/useImageMetadata";
import type { LocalImage } from "@/types";
import {
  estimateDecodedBytes,
  formatFileSize,
  formatMegapixels,
  formatModifiedTime,
  getAspectRatio,
  getImageFormat,
  splitImageFileName,
} from "@/utils/fileInfo";
import { useI18n } from "@/useI18n";

type Props = {
  image: LocalImage;
  metadata?: ImageMetadata;
  prefix?: string;
  className?: string;
  variant?: "full" | "compact";
};

export default function ImageInfoOverlay({
  image,
  metadata,
  prefix = "",
  className = "",
  variant = "full",
}: Props) {
  const { t, language } = useI18n();
  const { stem, extension } = splitImageFileName(image.name);
  const format = getImageFormat(image.name);
  const compact = variant === "compact";
  const metaItems = metadata
    ? [
        {
          key: "dimensions",
          label: t("dimensions"),
          value: `${metadata.width} × ${metadata.height}`,
        },
        {
          key: "aspectRatio",
          label: t("aspectRatio"),
          value: getAspectRatio(metadata.width, metadata.height),
        },
        {
          key: "megapixels",
          label: t("megapixels"),
          value: formatMegapixels(metadata.width, metadata.height),
        },
        {
          key: "fileSize",
          label: t("fileSize"),
          value: formatFileSize(image.size),
        },
        {
          key: "estimatedMemory",
          label: t("estimatedMemory"),
          value: `≈ ${formatFileSize(estimateDecodedBytes(metadata.width, metadata.height))}`,
        },
        {
          key: "modifiedTime",
          label: t("modifiedTime"),
          value: formatModifiedTime(image.lastModified, language),
        },
      ]
    : [];

  return (
    <div
      className={[
        "viewer-file-name",
        "image-info-overlay",
        compact ? "is-compact" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      title={image.name}
    >
      <div className="image-info-title">
        {prefix && <span className="file-name-prefix">{prefix}</span>}
        <span className="file-name-stem">{stem}</span>
        {extension && <span className="file-name-extension">{extension}</span>}
        {format !== "—" && <span className="image-info-format">{format}</span>}
      </div>

      {metadata ? (
        <div className="image-info-meta">
          {metaItems.map((item) => (
            <span key={item.key} title={item.label}>
              {!compact && <span className="image-info-meta-label">{item.label}</span>}
              {item.value}
            </span>
          ))}
        </div>
      ) : (
        <div className="image-info-meta">
          <span>{t("metadataLoading")}</span>
        </div>
      )}
    </div>
  );
}
