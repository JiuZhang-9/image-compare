import { describe, expect, it, vi } from "vitest";
import {
  chooseExportPath,
  getAnimationFramePivot,
  getDefaultExportName,
  getExportDimensions,
  getExportFileName,
  getOverlayContentRect,
  writeExportBlobToPath,
  type ComparisonExportImages,
} from "./exportComparison";

function images(widthA = 1600, heightA = 1000): ComparisonExportImages {
  return {
    imageA: { naturalWidth: widthA, naturalHeight: heightA } as HTMLImageElement,
    imageB: { naturalWidth: widthA, naturalHeight: heightA } as HTMLImageElement,
    nameA: "first.png",
    nameB: "second.png",
  };
}

describe("export comparison", () => {
  it("sizes side-by-side output from the image aspect instead of the canvas", () => {
    const bottomLabels = getExportDimensions(1000, 500, "side", images());
    expect(bottomLabels.width).toBe(2000);
    expect(bottomLabels.labelHeight).toBe(0);
    expect(bottomLabels.height).toBe(625);

    const topLabels = getExportDimensions(1000, 500, "side", images(), true);
    expect(topLabels.labelHeight).toBe(104);
    expect(topLabels.height).toBe(729);
  });

  it("keeps overlay output at the stage aspect", () => {
    expect(getExportDimensions(1000, 500, "overlay", images())).toEqual({
      width: 2000,
      height: 1000,
      labelHeight: 0,
    });
  });

  it("crops overlay exports to the image bounds instead of the stage margins", () => {
    const options = {
      layout: "overlay" as const,
      background: "black" as const,
      showNames: false,
      showBadges: false,
      namePosition: "bottom" as const,
      dividerWidth: 1,
      width: 1000,
      height: 500,
      position: 50,
      angle: 0,
      transformA: { zoom: 100, x: 0, y: 0, rotation: 0, flipX: false, flipY: false },
      transformB: { zoom: 100, x: 0, y: 0, rotation: 0, flipX: false, flipY: false },
    };

    expect(getOverlayContentRect(images(1600, 1000), options)).toEqual({
      x: 200,
      y: 0,
      width: 1600,
      height: 1000,
    });

    const portrait = getOverlayContentRect(images(1000, 1600), options);
    expect(portrait.width).toBeLessThan(2000);
    expect(portrait.height).toBe(1000);
  });

  it("sweeps the divider on the configured screen axis", () => {
    const options = {
      layout: "overlay" as const,
      background: "black" as const,
      showNames: false,
      showBadges: false,
      namePosition: "bottom" as const,
      dividerWidth: 1,
      width: 1000,
      height: 500,
      position: 50,
      angle: 45,
      pivot: { x: 0.4, y: 0.6 },
      transformA: { zoom: 100, x: 0, y: 0, rotation: 0, flipX: false, flipY: false },
      transformB: { zoom: 100, x: 0, y: 0, rotation: 0, flipX: false, flipY: false },
    };

    expect(getAnimationFramePivot(options, "horizontal", 0.25)).toEqual({
      x: 0.25,
      y: 0.6,
    });
    expect(getAnimationFramePivot(options, "vertical", 0.75)).toEqual({
      x: 0.4,
      y: 0.75,
    });
  });

  it("creates readable file names", () => {
    expect(getDefaultExportName(images(), "side", "png")).toBe(
      "first-vs-second-side.png",
    );
    expect(getDefaultExportName(images(), "overlay", "webm")).toBe(
      "first-vs-second-overlay.webm",
    );
  });

  it("uses a custom export name and normalizes the extension", () => {
    expect(getExportFileName(images(), "side", "png", "  对比 结果  ")).toBe(
      "对比 结果.png",
    );
    expect(getExportFileName(images(), "side", "png", "final.PNG")).toBe("final.png");
    expect(getExportFileName(images(), "overlay", "mp4", "a/b:c*?")).toBe("a-b-c--.mp4");
    expect(getExportFileName(images(), "side", "png", "   ")).toBe(
      "first-vs-second-side.png",
    );
  });

  it("chooses the destination path before the blob is written", async () => {
    const choosePath = vi.fn().mockResolvedValue("C:\\out\\对比.png");
    const writeFile = vi.fn().mockResolvedValue("C:\\out\\对比.png");

    window.electronAPI = {
      export: { choosePath, writeFile },
    } as unknown as NonNullable<Window["electronAPI"]>;

    try {
      const filePath = await chooseExportPath("对比.png", "png");

      expect(choosePath).toHaveBeenCalledWith({
        defaultName: "对比.png",
        filters: [{ name: "PNG 图片", extensions: ["png"] }],
      });
      expect(filePath).toBe("C:\\out\\对比.png");

      const blob = new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" });
      const savedPath = await writeExportBlobToPath(filePath!, blob);

      expect(savedPath).toBe("C:\\out\\对比.png");
      expect(writeFile).toHaveBeenCalledWith({
        filePath: "C:\\out\\对比.png",
        data: expect.any(Uint8Array),
      });

      choosePath.mockResolvedValue(null);
      expect(await chooseExportPath("对比.png", "png")).toBeNull();
    } finally {
      delete window.electronAPI;
    }
  });

  it("falls back to browser download when no path picker exists", async () => {
    expect(await chooseExportPath("对比.png", "png")).toBeUndefined();
    expect(await writeExportBlobToPath("C:\\out\\对比.png", new Blob([]))).toBeNull();
  });
});
