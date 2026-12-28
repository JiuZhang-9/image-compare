import { useMemo } from "react";
import type { LocalImage } from "@/types";

export type ImageMetadata = {
  width: number;
  height: number;
};

/**
 * Dimensions come from the thumbnail pipeline (one decode per image) and are
 * stored on LocalImage, so no extra full-size decoding happens here.
 */
export function useImageMetadata(images: LocalImage[]): Record<string, ImageMetadata> {
  return useMemo(() => {
    const metadata: Record<string, ImageMetadata> = {};

    for (const image of images) {
      if (image.width && image.height) {
        metadata[image.id] = { width: image.width, height: image.height };
      }
    }

    return metadata;
  }, [images]);
}
