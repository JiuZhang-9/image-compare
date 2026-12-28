// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { I18nProvider } from "@/i18n";
import type { LocalImage } from "@/types";
import ABCompareView from "./ABCompareView";
import MultiCompareView from "./MultiCompareView";

const images: LocalImage[] = [
  { id: "one", name: "first.png", url: "blob:first", size: 1024 },
  { id: "two", name: "second.png", url: "blob:second", size: 1024 },
  { id: "three", name: "third.png", url: "blob:third", size: 1024 },
];

function addToolbarTargets() {
  const center = document.createElement("div");
  center.id = "viewer-toolbar-center";
  document.body.append(center);

  const actions = document.createElement("div");
  actions.id = "viewer-toolbar-actions";
  document.body.append(actions);
}

function ABCompareHarness() {
  const [showFileNames, setShowFileNames] = useState(true);
  const [compareMode, setCompareMode] = useState<"side" | "overlay">("side");
  const [comparePosition, setComparePosition] = useState(50);
  const [compareAngle, setCompareAngle] = useState(0);
  const [comparePivot, setComparePivot] = useState({ x: 0.5, y: 0.5 });

  return (
    <>
      <button type="button" onClick={() => setComparePosition(72)}>
        set test position
      </button>
      <button type="button" onClick={() => setCompareAngle(30)}>
        set test angle
      </button>
      <ABCompareView
        imageA={images[0]}
        imageB={images[1]}
        compareMode={compareMode}
        onCompareModeChange={setCompareMode}
        comparePosition={comparePosition}
        onComparePositionChange={setComparePosition}
        compareAngle={compareAngle}
        comparePivot={comparePivot}
        onCompareAngleChange={setCompareAngle}
        onCompareRotate={setCompareAngle}
        onComparePivotChange={setComparePivot}
        onCompareRestore={(position, angle, pivot) => {
          setComparePosition(position);
          setCompareAngle(angle);
          setComparePivot(pivot);
        }}
        showFileNames={showFileNames}
        onToggleFileNames={() => setShowFileNames((current) => !current)}
        onSwapImages={() => undefined}
        imagesMetadata={{}}
      />
    </>
  );
}

function MultiCompareHarness() {
  const [showFileNames, setShowFileNames] = useState(true);

  return (
    <MultiCompareView
      images={images}
      metadata={{}}
      selectedImageId={images[0].id}
      showFileNames={showFileNames}
      onSelectImage={() => undefined}
      onOpenImage={() => undefined}
      onToggleFileNames={() => setShowFileNames((current) => !current)}
    />
  );
}

describe("comparison keyboard controls", () => {
  beforeEach(() => {
    localStorage.setItem("image-viewer-language", "en");
    addToolbarTargets();
  });

  afterEach(() => {
    cleanup();
    document.body.replaceChildren();
  });

  it("controls and resets the current A/B operation target", async () => {
    const user = userEvent.setup();

    render(
      <I18nProvider>
        <ABCompareHarness />
      </I18nProvider>,
    );

    const currentZoom = screen.getByRole("button", {
      name: /Zoom level of current target/,
    });

    expect(
      screen.getByRole("button", { name: "Side by Side" }).getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen.getByRole("button", { name: "Overlay" }).getAttribute("aria-pressed"),
    ).toBe("false");
    expect(
      screen
        .getByRole("img", { name: "first.png" })
        .closest(".ab-independent-viewport")
        ?.querySelector(".viewer-file-name .image-info-title")?.textContent,
    ).toContain("first.png");

    await user.click(screen.getByRole("button", { name: "Hide image info" }));
    expect(document.querySelector(".viewer-file-name")).toBeNull();
    expect(
      screen
        .getByRole("button", { name: "Show image info" })
        .getAttribute("aria-pressed"),
    ).toBe("false");

    await user.keyboard("+");
    expect(currentZoom.textContent).toContain("110%");
    expect(currentZoom.getAttribute("aria-label")).toContain("110%");

    await user.click(
      screen.getByRole("button", {
        name: "Rotate current target clockwise by 90°",
      }),
    );
    expect(screen.getByRole("img", { name: "first.png" }).style.transform).toContain(
      "rotate(90deg)",
    );
    expect(screen.getByRole("img", { name: "second.png" }).style.transform).toContain(
      "rotate(90deg)",
    );

    await user.keyboard("0");
    expect(currentZoom.textContent).toContain("100%");
    expect(screen.getByRole("img", { name: "first.png" }).style.transform).toContain(
      "rotate(0deg)",
    );

    await user.click(screen.getByRole("button", { name: "Adjust A" }));
    expect(
      screen.getByRole("button", { name: "Adjust A" }).getAttribute("aria-pressed"),
    ).toBe("true");
    await user.click(
      screen.getByRole("button", {
        name: "Rotate current target clockwise by 90°",
      }),
    );
    expect(screen.getByRole("img", { name: "first.png" }).style.transform).toContain(
      "rotate(90deg)",
    );
    expect(screen.getByRole("img", { name: "second.png" }).style.transform).toContain(
      "rotate(0deg)",
    );
  });

  it("resets A/B sync state from the toolbar", async () => {
    const user = userEvent.setup();

    render(
      <I18nProvider>
        <ABCompareHarness />
      </I18nProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Adjust A" }));
    await user.click(
      screen.getByRole("button", {
        name: "Rotate current target clockwise by 90°",
      }),
    );
    expect(screen.getByRole("img", { name: "first.png" }).style.transform).toContain(
      "rotate(90deg)",
    );
    expect(screen.getByRole("img", { name: "second.png" }).style.transform).toContain(
      "rotate(0deg)",
    );

    await user.click(
      screen.getByRole("button", {
        name: "Reset A/B sync state (shared transform and per-image calibration)",
      }),
    );

    expect(screen.getByRole("img", { name: "first.png" }).style.transform).toContain(
      "rotate(0deg)",
    );
    expect(screen.getByRole("img", { name: "second.png" }).style.transform).toContain(
      "rotate(0deg)",
    );
    expect(
      screen.getByRole("button", { name: "Sync" }).getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("resets the compare slider from the toolbar and context menu", async () => {
    const user = userEvent.setup();

    render(
      <I18nProvider>
        <ABCompareHarness />
      </I18nProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Overlay" }));
    const separator = screen.getByRole("separator");

    await user.click(screen.getByRole("button", { name: "set test position" }));
    await user.click(screen.getByRole("button", { name: "set test angle" }));
    expect(separator).toHaveAttribute("aria-valuenow", "72");
    expect(screen.getAllByRole("slider", { name: "Rotate divider" })[0]).toHaveAttribute(
      "aria-valuenow",
      "30",
    );

    await user.click(
      screen.getByRole("button", { name: "Reset compare slider (position and angle)" }),
    );
    expect(separator).toHaveAttribute("aria-valuenow", "50");
    expect(screen.getAllByRole("slider", { name: "Rotate divider" })[0]).toHaveAttribute(
      "aria-valuenow",
      "0",
    );

    await user.click(screen.getByRole("button", { name: "set test position" }));
    expect(separator).toHaveAttribute("aria-valuenow", "72");

    fireEvent.contextMenu(document.querySelector(".ab-independent-view")!);
    await user.click(screen.getByRole("menuitem", { name: "Reset slider" }));
    expect(separator).toHaveAttribute("aria-valuenow", "50");
  });

  it("controls and resets every image in grid mode", async () => {
    const user = userEvent.setup();

    render(
      <I18nProvider>
        <MultiCompareHarness />
      </I18nProvider>,
    );

    const globalZoom = screen.getByRole("button", {
      name: /Synchronized zoom level/,
    });
    const grid = document.querySelector<HTMLElement>(".multi-compare-view");

    expect(grid?.dataset.layoutColumns).toBe("3");
    expect(grid?.dataset.layoutRows).toBe("1");
    expect(grid?.style.getPropertyValue("--multi-grid-columns")).toBe("3");

    for (const image of screen.getAllByRole("img")) {
      expect(image.getAttribute("loading")).toBe("lazy");
      expect(image.getAttribute("decoding")).toBe("async");
      expect(
        image
          .closest(".multi-compare-image-area")
          ?.querySelector(".grid-card-name .image-info-title")?.textContent,
      ).toContain(image.getAttribute("alt"));
    }

    const fileNameToggle = screen.getByRole("button", {
      name: "Hide image info",
    });

    expect(fileNameToggle.getAttribute("aria-pressed")).toBe("true");
    await user.click(fileNameToggle);
    expect(
      screen
        .getByRole("button", { name: "Show image info" })
        .getAttribute("aria-pressed"),
    ).toBe("false");
    expect(document.querySelector(".grid-card-name")).toBeNull();

    await user.keyboard("+");
    expect(globalZoom.textContent).toContain("110%");
    expect(globalZoom.getAttribute("aria-label")).toContain("110%");

    await user.click(
      screen.getByRole("button", {
        name: "Rotate all images clockwise by 90°",
      }),
    );
    for (const image of screen.getAllByRole("img")) {
      expect(image.style.transform).toContain("rotate(90deg)");
    }

    await user.keyboard("0");
    expect(globalZoom.textContent).toContain("100%");
    for (const image of screen.getAllByRole("img")) {
      expect(image.style.transform).toContain("rotate(0deg)");
    }
  });

  it("zooms all images with Ctrl + wheel across the multi-image canvas", () => {
    render(
      <I18nProvider>
        <MultiCompareHarness />
      </I18nProvider>,
    );

    const globalZoom = screen.getByRole("button", {
      name: /Synchronized zoom level/,
    });
    const shell = document.querySelector<HTMLElement>(".multi-compare-shell");
    const grid = document.querySelector<HTMLElement>(".multi-compare-view");

    expect(shell).not.toBeNull();
    expect(grid).not.toBeNull();

    fireEvent.wheel(shell!, {
      deltaY: -100,
      ctrlKey: true,
      clientX: 10,
      clientY: 10,
    });

    expect(globalZoom.textContent).toContain("110%");

    fireEvent.wheel(grid!, {
      deltaY: 100,
      ctrlKey: true,
      clientX: 10,
      clientY: 10,
    });

    expect(globalZoom.textContent).toContain("100%");
  });
});
