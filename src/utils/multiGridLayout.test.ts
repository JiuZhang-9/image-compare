import { describe, expect, it } from "vitest";
import {
  getPreferredMultiGridColumns,
  getResponsiveMultiGridColumns,
} from "./multiGridLayout";

describe("multi-image grid layout", () => {
  it.each([
    [3, 3],
    [4, 2],
    [5, 3],
    [6, 3],
    [7, 3],
    [8, 3],
    [9, 3],
    [12, 3],
  ])("uses a balanced layout for %i images", (imageCount, columns) => {
    expect(getPreferredMultiGridColumns(imageCount)).toBe(columns);
  });

  it("reduces the column count when the viewer becomes narrow", () => {
    expect(getResponsiveMultiGridColumns(8, 1200)).toBe(3);
    expect(getResponsiveMultiGridColumns(8, 800)).toBe(3);
    expect(getResponsiveMultiGridColumns(8, 600)).toBe(2);
    expect(getResponsiveMultiGridColumns(4, 430)).toBe(1);
  });
});
