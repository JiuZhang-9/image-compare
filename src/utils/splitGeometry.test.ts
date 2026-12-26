import { describe, expect, it } from "vitest";
import {
  applyDividerPositionDrag,
  applyDividerRotationDrag,
  getDividerDragAxis,
  getDividerDragDelta,
  getDividerDragMode,
  getDividerHandlePoint,
  getDividerPivot,
  getDividerPositionFromPoint,
  getDividerPositionFromPivot,
  getDividerTopIntersectionX,
  getOverlayClipPath,
  getOverlayClipPolygon,
} from "./splitGeometry";

describe("split geometry", () => {
  it("returns the right half for an unrotated divider", () => {
    expect(getOverlayClipPath(1000, 500, 50, 0)).toBe(
      "polygon(50% 0%, 100% 0%, 100% 100%, 50% 100%)",
    );
  });

  it("returns a diagonal half-plane when rotated", () => {
    const path = getOverlayClipPath(1000, 500, 50, 45);

    expect(path).toContain("75% 0%");
    expect(path).toContain("100% 0%");
    expect(path).toContain("100% 100%");
    expect(path).toContain("25% 100%");
  });

  it("returns the bottom half when the divider is parallel to the stage", () => {
    const path = getOverlayClipPath(1000, 500, 50, 90);

    expect(path).toContain("100% 50%");
    expect(path).toContain("100% 100%");
    expect(path).toContain("0% 100%");
    expect(path).toContain("0% 50%");
  });

  it("keeps the clip polygon inside the stage bounds", () => {
    const points = getOverlayClipPolygon(1000, 500, 50, -45);

    expect(points.length).toBe(4);

    for (const point of points) {
      expect(point.x).toBeGreaterThanOrEqual(0);
      expect(point.x).toBeLessThanOrEqual(1000);
      expect(point.y).toBeGreaterThanOrEqual(0);
      expect(point.y).toBeLessThanOrEqual(500);
    }
  });

  it("moves the horizontal divider along its normal", () => {
    expect(getDividerPivot(1000, 500, 50, 90)).toEqual({ x: 500, y: 250 });
    expect(getDividerPivot(1000, 500, 25, 90).x).toBeCloseTo(500);
    expect(getDividerPivot(1000, 500, 25, 90).y).toBeCloseTo(125);
  });

  it("places the handle on the central screen axis", () => {
    expect(getDividerHandlePoint(1000, 500, 30, 0)).toEqual({ x: 300, y: 250 });
    expect(getDividerHandlePoint(1000, 500, 25, 90).x).toBeCloseTo(500);
    expect(getDividerHandlePoint(1000, 500, 25, 90).y).toBeCloseTo(125);
    expect(getDividerHandlePoint(1000, 500, 50, 45)).toEqual({ x: 500, y: 250 });
  });

  it("keeps horizontal drags horizontal until the divider is mostly horizontal", () => {
    expect(getDividerDragAxis(0)).toBe("horizontal");
    expect(getDividerDragAxis(45)).toBe("horizontal");
    expect(getDividerDragAxis(60)).toBe("horizontal");
    expect(getDividerDragAxis(70)).toBe("vertical");
    expect(getDividerDragAxis(90)).toBe("vertical");
  });

  it("derives the slider position from a fixed pivot", () => {
    const pivot = getDividerPivot(1000, 500, 30, 45);
    expect(getDividerPositionFromPivot(1000, 500, 45, pivot)).toBeCloseTo(30);

    const explicitPivot = { x: 300, y: 250 };
    const position = getDividerPositionFromPivot(1000, 500, 45, explicitPivot);
    const clip = getOverlayClipPolygon(1000, 500, position, 45, explicitPivot);
    expect(clip.length).toBeGreaterThanOrEqual(3);
  });

  it("projects drag deltas onto the active screen axis", () => {
    expect(getDividerDragDelta(0, 100, 80)).toBe(100);
    expect(getDividerDragDelta(90, 100, 80)).toBe(80);
    expect(getDividerDragDelta(45, 100, 80)).toBeCloseTo(70.7107, 3);
  });

  it("derives position from the point projection on the normal", () => {
    expect(getDividerPositionFromPoint(1000, 500, 0, 300, 250)).toBeCloseTo(30);
    expect(getDividerPositionFromPoint(1000, 500, 90, 500, 125)).toBeCloseTo(25);
  });

  it("resolves free, fine, and coarse drag modes", () => {
    expect(getDividerDragMode({})).toBe("free");
    expect(getDividerDragMode({ shiftKey: true })).toBe("fine");
    expect(getDividerDragMode({ ctrlKey: true })).toBe("coarse");
    expect(getDividerDragMode({ metaKey: true, shiftKey: true })).toBe("fine");
    expect(getDividerDragMode({ ctrlKey: true, shiftKey: true })).toBe("fine");
  });

  it("slows fine drags and accelerates coarse drags", () => {
    expect(
      applyDividerPositionDrag({
        mode: "free",
        anchorValue: 50,
        delta: 100,
        projection: 1000,
      }),
    ).toBe(60);

    expect(
      applyDividerPositionDrag({
        mode: "fine",
        anchorValue: 50,
        delta: 100,
        projection: 1000,
      }),
    ).toBe(53);

    expect(
      applyDividerPositionDrag({
        mode: "coarse",
        anchorValue: 50,
        delta: 100,
        projection: 1000,
      }),
    ).toBe(70);
  });

  it("steps rotation by 1° when fine and 15° when coarse", () => {
    expect(
      applyDividerRotationDrag({
        mode: "fine",
        anchorAngle: 0,
        delta: 10,
      }),
    ).toBe(3);

    expect(
      applyDividerRotationDrag({
        mode: "coarse",
        anchorAngle: 0,
        delta: 10,
      }),
    ).toBe(15);
  });

  it("clamps rotation at the parallel position", () => {
    expect(
      applyDividerRotationDrag({
        mode: "free",
        anchorAngle: 80,
        delta: 30,
      }),
    ).toBe(90);
  });

  it("falls back to an inset before the stage is measured", () => {
    expect(getOverlayClipPath(0, 0, 37, 12)).toBe("inset(0 0 0 37%)");
  });

  it("finds where the divider crosses the top edge for the ruler cursor", () => {
    expect(getDividerTopIntersectionX(1000, 500, 0, { x: 400, y: 250 })).toBe(400);
    expect(getDividerTopIntersectionX(1000, 500, 45, { x: 200, y: 100 })).toBeCloseTo(
      300,
    );
    expect(getDividerTopIntersectionX(1000, 500, -45, { x: 500, y: 100 })).toBeCloseTo(
      400,
    );
    expect(getDividerTopIntersectionX(1000, 500, 90, { x: 320, y: 250 })).toBe(320);
    expect(getDividerTopIntersectionX(0, 0, 0, { x: 320, y: 250 })).toBe(0);
  });
});
