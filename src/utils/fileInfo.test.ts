import { describe, expect, it } from "vitest";
import {
  estimateDecodedBytes,
  formatFileSize,
  formatMegapixels,
  formatSignedFileSize,
  getAspectRatio,
  getFolderPath,
  getImageFormat,
  getImageOrientation,
  isInvalidImageName,
  replaceImageFileStem,
  splitImageFileName,
} from "./fileInfo";

describe("fileInfo", () => {
  it("formats kilobytes and megabytes", () => {
    expect(formatFileSize(0)).toBe("—");
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2 KB");
    expect(formatFileSize(1536 * 1024)).toBe("1.5 MB");
  });

  it("formats signed size differences", () => {
    expect(formatSignedFileSize(0)).toBe("0 B");
    expect(formatSignedFileSize(2048)).toBe("+2 KB");
    expect(formatSignedFileSize(-2048)).toBe("−2 KB");
  });

  it("extracts uppercase formats", () => {
    expect(getImageFormat("hero-banner@2x.png")).toBe("PNG");
    expect(getImageFormat("photo.JPEG")).toBe("JPEG");
    expect(getImageFormat("no-extension")).toBe("—");
  });

  it("splits and replaces stems while keeping extensions", () => {
    expect(splitImageFileName("hero.final.png")).toEqual({
      stem: "hero.final",
      extension: ".png",
    });
    expect(splitImageFileName(".preview")).toEqual({
      stem: ".preview",
      extension: "",
    });
    expect(replaceImageFileStem("hero.final.png", "renamed")).toBe("renamed.png");
    expect(isInvalidImageName("a/b")).toBe(true);
    expect(isInvalidImageName("正常名字")).toBe(false);
  });

  it("labels common aspect ratios and falls back to decimals", () => {
    expect(getAspectRatio(1920, 1080)).toBe("16:9");
    expect(getAspectRatio(1200, 800)).toBe("3:2");
    expect(getAspectRatio(1000, 1000)).toBe("1:1");
    expect(getAspectRatio(1080, 1920)).toBe("9:16");
    expect(getAspectRatio(1234, 800)).toBe("1.54:1");
    expect(getAspectRatio(0, 100)).toBe("—");
  });

  it("derives orientation, megapixels, and decoded memory estimates", () => {
    expect(getImageOrientation(1920, 1080)).toBe("landscape");
    expect(getImageOrientation(1080, 1920)).toBe("portrait");
    expect(getImageOrientation(800, 800)).toBe("square");
    expect(formatMegapixels(1920, 1080)).toBe("2.07 MP");
    expect(formatMegapixels(64, 64)).toBe("4096 px");
    expect(estimateDecodedBytes(1000, 500)).toBe(2_000_000);
  });

  it("extracts folder paths for both Windows and POSIX sources", () => {
    expect(getFolderPath("D:/Images/shot.png")).toBe("D:/Images");
    expect(getFolderPath("D:\\Images\\shot.png")).toBe("D:\\Images");
    expect(getFolderPath(undefined)).toBe("—");
  });
});
