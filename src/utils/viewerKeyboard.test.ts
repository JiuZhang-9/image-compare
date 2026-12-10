import { describe, expect, it } from "vitest";
import {
  getRotationDegrees,
  getTransformKeyboardAction,
  getViewerKeyboardAction,
} from "./viewerKeyboard";

describe("getTransformKeyboardAction", () => {
  it.each([
    ["+", "zoom-in"],
    ["=", "zoom-in"],
    ["-", "zoom-out"],
    ["0", "reset-view"],
    ["Home", "reset-view"],
    ["r", "rotate-clockwise"],
    ["R", "rotate-clockwise"],
    ["d", "flip-horizontal"],
    ["D", "flip-horizontal"],
    ["f", "fit-view"],
    ["F", "fit-view"],
  ] as const)("maps %s to a transform action", (key, expectedAction) => {
    expect(getTransformKeyboardAction(key)).toBe(expectedAction);
  });

  it("maps modified zoom, rotate, reset, and undo shortcuts", () => {
    expect(getTransformKeyboardAction("q", { ctrlKey: true })).toBe("zoom-out");
    expect(getTransformKeyboardAction("e", { ctrlKey: true })).toBe("zoom-in");
    expect(getTransformKeyboardAction("m", { ctrlKey: true })).toBe("reset-all");
    expect(getTransformKeyboardAction("r", { ctrlKey: true })).toBe("rotate-clockwise");
    expect(getTransformKeyboardAction("r", { shiftKey: true })).toBe("rotate-clockwise");
    expect(getTransformKeyboardAction("r", { altKey: true })).toBe(
      "rotate-counter-clockwise",
    );
    expect(getTransformKeyboardAction("d", { ctrlKey: true })).toBe("flip-vertical");
    expect(getTransformKeyboardAction("d", { metaKey: true })).toBe("flip-vertical");
    expect(getTransformKeyboardAction("z", { ctrlKey: true })).toBe("undo");
    expect(getTransformKeyboardAction("q", { metaKey: true })).toBe("zoom-out");
  });

  it("derives the rotation step from modifiers", () => {
    expect(getRotationDegrees()).toBe(90);
    expect(getRotationDegrees({ shiftKey: true })).toBe(45);
    expect(getRotationDegrees({ ctrlKey: true })).toBe(180);
    expect(getRotationDegrees({ metaKey: true })).toBe(180);
    expect(getRotationDegrees({ ctrlKey: true, shiftKey: true })).toBe(180);
  });

  it("leaves unrelated keys available to the current mode", () => {
    expect(getTransformKeyboardAction("ArrowRight")).toBeNull();
  });
});

describe("getViewerKeyboardAction", () => {
  it.each([
    ["+", "zoom-in"],
    ["=", "zoom-in"],
    ["-", "zoom-out"],
    ["0", "reset-view"],
    ["Home", "reset-view"],
    ["r", "rotate-clockwise"],
    ["R", "rotate-clockwise"],
    ["d", "flip-horizontal"],
    ["D", "flip-horizontal"],
    ["f", "fit-view"],
    ["F", "fit-view"],
    ["ArrowLeft", "select-previous"],
    ["ArrowRight", "select-next"],
  ] as const)("maps %s in single-image mode", (key, expectedAction) => {
    expect(getViewerKeyboardAction({ key, viewMode: "single", imageCount: 2 })).toBe(
      expectedAction,
    );
  });

  it("passes rotation modifiers through in single-image mode", () => {
    expect(
      getViewerKeyboardAction({
        key: "r",
        viewMode: "single",
        imageCount: 2,
        ctrlKey: true,
      }),
    ).toBe("rotate-clockwise");
    expect(
      getViewerKeyboardAction({
        key: "r",
        viewMode: "single",
        imageCount: 2,
        altKey: true,
      }),
    ).toBe("rotate-counter-clockwise");
  });

  it.each(["compare", "grid"] as const)(
    "does not mutate the hidden single-image transform in %s mode",
    (viewMode) => {
      expect(getViewerKeyboardAction({ key: "+", viewMode, imageCount: 2 })).toBeNull();
      expect(getViewerKeyboardAction({ key: "0", viewMode, imageCount: 2 })).toBeNull();
      expect(getViewerKeyboardAction({ key: "r", viewMode, imageCount: 2 })).toBeNull();
    },
  );

  it("allows Escape to stop panning in every mode", () => {
    expect(
      getViewerKeyboardAction({
        key: "Escape",
        viewMode: "compare",
        imageCount: 2,
      }),
    ).toBe("stop-panning");
  });

  it("does not navigate an empty image list", () => {
    expect(
      getViewerKeyboardAction({
        key: "ArrowRight",
        viewMode: "single",
        imageCount: 0,
      }),
    ).toBeNull();
  });
});
