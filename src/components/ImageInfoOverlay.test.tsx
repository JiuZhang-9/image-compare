// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { I18nProvider } from "@/i18n";
import type { LocalImage } from "@/types";
import ImageInfoOverlay from "./ImageInfoOverlay";
import type { ImageMetadata } from "@/hooks/useImageMetadata";

const image: LocalImage = {
  id: "one",
  name: "hero.final.png",
  url: "blob:hero",
  size: 2_400_000,
  lastModified: new Date(2026, 0, 2, 15, 30).getTime(),
};

const metadata: ImageMetadata = { width: 1920, height: 1080 };

describe("ImageInfoOverlay", () => {
  beforeEach(() => {
    localStorage.setItem("image-viewer-language", "zh");
  });

  afterEach(cleanup);

  it("shows the name, format, resolution, aspect ratio, size and time", () => {
    const { container } = render(
      <I18nProvider>
        <ImageInfoOverlay image={image} metadata={metadata} />
      </I18nProvider>,
    );
    const text = container.textContent ?? "";

    expect(screen.getByText("hero.final")).toBeTruthy();
    expect(screen.getByText(".png")).toBeTruthy();
    expect(screen.getByText("PNG")).toBeTruthy();
    expect(text).toContain("1920 × 1080");
    expect(text).toContain("16:9");
    expect(text).toContain("2.07 MP");
    expect(text).toContain("2.3 MB");
    expect(text).toContain("2026");
  });

  it("stacks each metadata item on its own labelled line", () => {
    const { container } = render(
      <I18nProvider>
        <ImageInfoOverlay image={image} metadata={metadata} />
      </I18nProvider>,
    );
    const rows = container.querySelectorAll(".image-info-meta > span");

    expect(rows).toHaveLength(6);
    expect(rows[0]?.textContent).toContain("尺寸");
    expect(rows[0]?.textContent).toContain("1920 × 1080");
    expect(container.querySelector(".image-info-meta-label")).toBeTruthy();
  });

  it("keeps all values in the compact variant with smaller styling", () => {
    const { container } = render(
      <I18nProvider>
        <ImageInfoOverlay image={image} metadata={metadata} variant="compact" />
      </I18nProvider>,
    );
    const text = container.textContent ?? "";

    expect(text).toContain("1920 × 1080");
    expect(text).toContain("16:9");
    expect(text).toContain("2.07 MP");
    expect(text).toContain("2026");
    expect(container.firstElementChild?.className).toContain("is-compact");
    expect(container.querySelector(".image-info-meta-label")).toBeNull();
  });
});
