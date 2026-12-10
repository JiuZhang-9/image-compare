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
          <span title={t("dimensions")}>
            {metadata.width} × {metadata.height}
          </span>
          <span title={t("aspectRatio")}>
            {getAspectRatio(metadata.width, metadata.height)}
          </span>
          <span title={t("megapixels")}>
            {formatMegapixels(metadata.width, metadata.height)}
          </span>
          <span title={t("fileSize")}>{formatFileSize(image.size)}</span>
          <span title={t("estimatedMemory")}>
            ≈ {formatFileSize(estimateDecodedBytes(metadata.width, metadata.height))}
          </span>
          <span title={t("modifiedTime")}>
            {formatModifiedTime(image.lastModified, language)}
          </span>
        </div>
      ) : (
        <div className="image-info-meta">
          <span>{t("metadataLoading")}</span>
        </div>
      )}
    </div>
  );
}
