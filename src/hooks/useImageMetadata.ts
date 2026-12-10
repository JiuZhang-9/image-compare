import { useEffect, useState } from "react";
import type { LocalImage } from "@/types";

export type ImageMetadata = {
  width: number;
  height: number;
};

export function useImageMetadata(images: LocalImage[]): Record<string, ImageMetadata> {
  const [metadata, setMetadata] = useState<Record<string, ImageMetadata>>({});

  useEffect(() => {
    if (images.length === 0) {
      return;
    }

    let cancelled = false;
    const next: Record<string, ImageMetadata> = {};
    let pending = images.length;

    const settle = () => {
      pending -= 1;
      if (pending === 0 && !cancelled) {
        setMetadata(next);
      }
    };

    for (const image of images) {
      const probe = new Image();
      probe.onload = () => {
        if (probe.naturalWidth > 0 && probe.naturalHeight > 0) {
          next[image.id] = {
            width: probe.naturalWidth,
            height: probe.naturalHeight,
          };
        }
        settle();
      };
      probe.onerror = settle;
      probe.src = image.url;
    }

    return () => {
      cancelled = true;
    };
  }, [images]);

  return metadata;
}
