// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n";
import ViewerToolbar from "./ViewerToolbar";

describe("ViewerToolbar transform actions", () => {
  beforeEach(() => {
    localStorage.setItem("image-viewer-language", "en");
  });

  afterEach(() => {
    cleanup();
  });

  it("visually and semantically distinguishes rotate from reset", async () => {
    const user = userEvent.setup();
    const onRotate = vi.fn();
    const onRotateCounterClockwise = vi.fn();
    const onReset = vi.fn();
    const onToggleFileNames = vi.fn();

    render(
      <I18nProvider>
        <ViewerToolbar
          viewMode="single"
          zoom={125}
          rotation={90}
          onZoomOut={vi.fn()}
          onZoomIn={vi.fn()}
          onReset={onReset}
          onRotate={onRotate}
          onRotateCounterClockwise={onRotateCounterClockwise}
          onFit={vi.fn()}
          flipX={false}
          flipY={false}
          onFlipHorizontal={vi.fn()}
          onFlipVertical={vi.fn()}
          showFileNames={true}
          onToggleFileNames={onToggleFileNames}
        />
      </I18nProvider>,
    );

    const rotate = screen.getByRole("button", {
      name: "Rotate clockwise 90°",
    });
    const reset = screen.getByRole("button", { name: /Reset current transform/ });

    expect(rotate.classList.contains("transform-rotate-button")).toBe(true);
    expect(rotate.textContent).toContain("Rotate 90°");
    expect(rotate.getAttribute("title")).toContain("R");
    expect(rotate.getAttribute("title")).toContain("Ctrl+R 180°");
    expect(reset?.classList.contains("transform-reset-button")).toBe(true);
    expect(reset?.textContent).toContain("Reset transform");
    expect(reset?.getAttribute("title")).toContain("0");
    expect(screen.getByRole("button", { name: "Hide image info" })).toHaveAttribute(
      "title",
      "Hide image info · Tab",
    );
    expect(
      screen.getByRole("button", {
        name: "Reset current view: Zoom 125%, Rotation 90°",
      }),
    ).toBeDefined();
    expect(
      screen
        .getByRole("button", {
          name: "Reset current view: Zoom 125%, Rotation 90°",
        })
        .getAttribute("aria-live"),
    ).toBe("polite");
    expect(screen.getByText("125% · 90°")).toBeDefined();

    await user.click(screen.getByRole("button", { name: "Hide image info" }));

    await user.click(rotate);
    await user.click(screen.getByRole("button", { name: "Rotate counterclockwise 90°" }));
    if (reset) {
      await user.click(reset);
    }

    expect(onRotate).toHaveBeenCalledOnce();
    expect(onRotateCounterClockwise).toHaveBeenCalledOnce();
    expect(onReset).toHaveBeenCalledOnce();
    expect(onToggleFileNames).toHaveBeenCalledOnce();
  });
});
