// @vitest-environment jsdom

import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { LocalImage } from "@/types";
import { useImageMetadata } from "./useImageMetadata";

function image(id: string, width?: number, height?: number): LocalImage {
  return {
    id,
    name: `${id}.png`,
    url: `blob:${id}`,
    size: 1024,
    width,
    height,
  };
}

describe("useImageMetadata", () => {
  it("derives dimensions from LocalImage without re-decoding", () => {
    const initial = [image("one", 1920, 1080), image("two")];
    const { result, rerender } = renderHook(
      ({ images }: { images: LocalImage[] }) => useImageMetadata(images),
      { initialProps: { images: initial } },
    );

    expect(result.current).toEqual({ one: { width: 1920, height: 1080 } });

    const first = result.current;
    rerender({ images: initial });
    expect(result.current).toBe(first);

    rerender({ images: [image("one", 1920, 1080), image("two", 800, 600)] });
    expect(result.current).toEqual({
      one: { width: 1920, height: 1080 },
      two: { width: 800, height: 600 },
    });

    rerender({ images: [image("two", 800, 600)] });
    expect(result.current).toEqual({ two: { width: 800, height: 600 } });
  });
});
