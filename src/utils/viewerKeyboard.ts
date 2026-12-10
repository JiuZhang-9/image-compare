import type { ViewMode } from "@/types";

export type ViewerKeyboardAction =
  | "stop-panning"
  | "zoom-in"
  | "zoom-out"
  | "reset-view"
  | "reset-all"
  | "fit-view"
  | "undo"
  | "rotate-clockwise"
  | "rotate-counter-clockwise"
  | "flip-horizontal"
  | "flip-vertical"
  | "select-previous"
  | "select-next";

export type TransformKeyboardAction = Extract<
  ViewerKeyboardAction,
  | "zoom-in"
  | "zoom-out"
  | "reset-view"
  | "reset-all"
  | "fit-view"
  | "undo"
  | "rotate-clockwise"
  | "rotate-counter-clockwise"
  | "flip-horizontal"
  | "flip-vertical"
>;

type ViewerKeyboardContext = {
  key: string;
  viewMode: ViewMode;
  imageCount: number;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
};

type KeyModifiers = {
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
};

type RotationModifiers = {
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
};

export function isTextEditingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.isContentEditable
  );
}

export function getRotationDegrees({
  ctrlKey = false,
  metaKey = false,
  shiftKey = false,
}: RotationModifiers = {}) {
  if (ctrlKey || metaKey) {
    return 180;
  }

  if (shiftKey) {
    return 45;
  }

  return 90;
}

export function getViewerKeyboardAction({
  key,
  viewMode,
  imageCount,
  ctrlKey = false,
  metaKey = false,
  shiftKey = false,
  altKey = false,
}: ViewerKeyboardContext): ViewerKeyboardAction | null {
  if (key === "Escape") {
    return "stop-panning";
  }

  if (viewMode !== "single") {
    return null;
  }

  const transformAction = getTransformKeyboardAction(key, {
    ctrlKey,
    metaKey,
    shiftKey,
    altKey,
  });

  if (transformAction) {
    return transformAction;
  }

  if (imageCount === 0) {
    return null;
  }

  if (key === "ArrowLeft") {
    return "select-previous";
  }

  if (key === "ArrowRight") {
    return "select-next";
  }

  return null;
}

export function getTransformKeyboardAction(
  key: string,
  modifiers: KeyModifiers = {},
): TransformKeyboardAction | null {
  const { ctrlKey = false, metaKey = false, altKey = false } = modifiers;
  const modified = ctrlKey || metaKey;
  const lowerKey = key.toLowerCase();

  if (modified && lowerKey === "z") {
    return "undo";
  }

  if (modified && lowerKey === "m") {
    return "reset-all";
  }

  if (modified && lowerKey === "q") {
    return "zoom-out";
  }

  if (modified && lowerKey === "e") {
    return "zoom-in";
  }

  if (lowerKey === "r") {
    return altKey ? "rotate-counter-clockwise" : "rotate-clockwise";
  }

  if (lowerKey === "d") {
    return modified ? "flip-vertical" : "flip-horizontal";
  }

  if (key === "+" || key === "=") {
    return "zoom-in";
  }

  if (key === "-") {
    return "zoom-out";
  }

  if (key === "0" || key === "Home") {
    return "reset-view";
  }

  if (!modified && lowerKey === "f") {
    return "fit-view";
  }

  return null;
}
