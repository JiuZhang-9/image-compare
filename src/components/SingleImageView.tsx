import { memo } from "react";
import type { ImageMetadata } from "@/hooks/useImageMetadata";
import type { LocalImage } from "@/types";
import { hasSameDisplayImage } from "@/utils/imageDisplay";
import ImageInfoOverlay from "./ImageInfoOverlay";

type Props = {
  image: LocalImage;
  metadata?: ImageMetadata;
  showFileName: boolean;
  rotation: number;
  transform: string;
  onImageLoadError?: (imageId: string) => void;
};

function SingleImageView({
  image,
  metadata,
  showFileName,
  rotation,
  transform,
  onImageLoadError,
}: Props) {
  const isQuarterTurn = Math.abs(rotation % 180) === 90;

  return (
    <div className="single-view">
      <img
        className={
          isQuarterTurn ? "single-view-image is-quarter-turn" : "single-view-image"
        }
        src={image.url}
        alt={image.name}
        decoding="async"
        draggable={false}
        onError={() => onImageLoadError?.(image.id)}
        style={{ transform }}
      />
      {showFileName && (
        <ImageInfoOverlay
          image={image}
          metadata={metadata}
          className="single-file-name"
        />
      )}
    </div>
  );
}

export default memo(SingleImageView, (previous, next) => {
  return (
    hasSameDisplayImage(previous.image, next.image) &&
    previous.metadata === next.metadata &&
    previous.showFileName === next.showFileName &&
    previous.rotation === next.rotation &&
    previous.transform === next.transform &&
    previous.onImageLoadError === next.onImageLoadError
  );
});
