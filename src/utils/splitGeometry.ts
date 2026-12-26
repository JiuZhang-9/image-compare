export type SplitPoint = {
  x: number;
  y: number;
};

export type DividerDragMode = "free" | "fine" | "coarse";

export type DividerModifiers = {
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
};

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function getDividerNormal(angle: number): SplitPoint {
  const radians = (angle * Math.PI) / 180;

  return {
    x: Math.cos(radians),
    y: Math.sin(radians),
  };
}

export function getDividerProjection(width: number, height: number, angle: number) {
  const normal = getDividerNormal(angle);

  return Math.abs(normal.x) * width + Math.abs(normal.y) * height;
}

/**
 * Position is measured along the divider normal, so a horizontal divider
 * still has a meaningful 0–100% travel range.
 */
export function getDividerPivot(
  width: number,
  height: number,
  position: number,
  angle: number,
): SplitPoint {
  const normal = getDividerNormal(angle);
  const projection = getDividerProjection(width, height, angle);
  const distance = ((position - 50) / 100) * projection;

  return {
    x: width / 2 + normal.x * distance,
    y: height / 2 + normal.y * distance,
  };
}

export function getDividerPositionFromPoint(
  width: number,
  height: number,
  angle: number,
  pointX: number,
  pointY: number,
  min = 0,
  max = 100,
) {
  if (width <= 0 || height <= 0) {
    return 50;
  }

  const normal = getDividerNormal(angle);
  const projection = getDividerProjection(width, height, angle);

  if (projection <= 0) {
    return 50;
  }

  const distance = (pointX - width / 2) * normal.x + (pointY - height / 2) * normal.y;

  return clamp(50 + (distance / projection) * 100, min, max);
}

export function getDividerPositionFromPivot(
  width: number,
  height: number,
  angle: number,
  pivot: SplitPoint,
  min = 0,
  max = 100,
) {
  if (width <= 0 || height <= 0) {
    return 50;
  }

  const normal = getDividerNormal(angle);
  const projection = getDividerProjection(width, height, angle);

  if (projection <= 0) {
    return 50;
  }

  const distance = (pivot.x - width / 2) * normal.x + (pivot.y - height / 2) * normal.y;

  return clamp(50 + (distance / projection) * 100, min, max);
}

/**
 * X coordinate where the divider line crosses the top edge (y = 0) of the stage.
 * Used by the percentage ruler cursor and the floating divider readout.
 */
export function getDividerTopIntersectionX(
  width: number,
  height: number,
  angle: number,
  pivot: SplitPoint,
) {
  if (width <= 0 || height <= 0) {
    return 0;
  }

  const radians = (angle * Math.PI) / 180;
  const cos = Math.cos(radians);

  if (Math.abs(cos) < 1e-6) {
    return clamp(pivot.x, 0, width);
  }

  return clamp(pivot.x + pivot.y * Math.tan(radians), 0, width);
}

export function getDividerDragMode({
  shiftKey = false,
  ctrlKey = false,
  metaKey = false,
}: DividerModifiers): DividerDragMode {
  if ((ctrlKey || metaKey) && shiftKey) {
    return "fine";
  }

  if (ctrlKey || metaKey) {
    return "coarse";
  }

  if (shiftKey) {
    return "fine";
  }

  return "free";
}

export function getDividerDragGain(mode: DividerDragMode) {
  if (mode === "fine") {
    return 0.25;
  }

  if (mode === "coarse") {
    return 2;
  }

  return 1;
}

export function getDividerPositionStep(mode: DividerDragMode) {
  if (mode === "fine") {
    return 1;
  }

  if (mode === "coarse") {
    return 10;
  }

  return 0;
}

export function getDividerAngleStep(mode: DividerDragMode) {
  if (mode === "fine") {
    return 1;
  }

  if (mode === "coarse") {
    return 15;
  }

  return 0;
}

export function quantize(value: number, step: number) {
  if (step <= 0) {
    return Math.round(value * 10) / 10;
  }

  return Math.round(value / step) * step;
}

export function applyDividerPositionDrag({
  mode,
  anchorValue,
  delta,
  projection,
  min = 0,
  max = 100,
}: {
  mode: DividerDragMode;
  anchorValue: number;
  delta: number;
  projection: number;
  min?: number;
  max?: number;
}) {
  if (projection <= 0) {
    return anchorValue;
  }

  const raw = anchorValue + (delta / projection) * 100 * getDividerDragGain(mode);

  return clamp(quantize(raw, getDividerPositionStep(mode)), min, max);
}

export function normalizeAngleDelta(delta: number) {
  return ((((delta + 180) % 360) + 360) % 360) - 180;
}

export function applyDividerRotationDrag({
  mode,
  anchorAngle,
  delta,
  min = -90,
  max = 90,
}: {
  mode: DividerDragMode;
  anchorAngle: number;
  delta: number;
  min?: number;
  max?: number;
}) {
  const raw = anchorAngle + delta * getDividerDragGain(mode);

  return clamp(quantize(raw, getDividerAngleStep(mode)), min, max);
}

export function getDividerDragCursor(angle: number) {
  return getDividerDragAxis(angle) === "horizontal" ? "ew-resize" : "ns-resize";
}

function clipToHalfPlane(
  points: SplitPoint[],
  pivot: SplitPoint,
  normal: SplitPoint,
): SplitPoint[] {
  const signedDistance = (point: SplitPoint) =>
    (point.x - pivot.x) * normal.x + (point.y - pivot.y) * normal.y;
  const result: SplitPoint[] = [];

  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    const currentDistance = signedDistance(current);
    const nextDistance = signedDistance(next);
    const currentInside = currentDistance >= 0;
    const nextInside = nextDistance >= 0;

    if (currentInside && nextInside) {
      result.push(next);
      continue;
    }

    if (currentInside !== nextInside) {
      const ratio = currentDistance / (currentDistance - nextDistance);
      result.push({
        x: current.x + (next.x - current.x) * ratio,
        y: current.y + (next.y - current.y) * ratio,
      });

      if (nextInside) {
        result.push(next);
      }
    }
  }

  return result;
}

/**
 * The B image occupies the half-plane on the positive normal side of the
 * divider line. Position travels along the normal through the stage centre.
 */
export function getOverlayClipPolygon(
  width: number,
  height: number,
  position: number,
  angle: number,
  pivot?: SplitPoint,
): SplitPoint[] {
  if (width <= 0 || height <= 0) {
    return [];
  }

  return clipToHalfPlane(
    [
      { x: 0, y: 0 },
      { x: width, y: 0 },
      { x: width, y: height },
      { x: 0, y: height },
    ],
    pivot ?? getDividerPivot(width, height, position, angle),
    getDividerNormal(angle),
  );
}

function percent(value: number) {
  return `${Number((value * 100).toFixed(4))}%`;
}

export function getOverlayClipPath(
  width: number,
  height: number,
  position: number,
  angle: number,
  pivot?: SplitPoint,
): string {
  if (width <= 0 || height <= 0) {
    return `inset(0 0 0 ${position}%)`;
  }

  const points = getOverlayClipPolygon(width, height, position, angle, pivot);

  if (points.length < 3) {
    return "inset(0)";
  }

  return `polygon(${points
    .map((point) => `${percent(point.x / width)} ${percent(point.y / height)}`)
    .join(", ")})`;
}

export function getDividerDragAxis(angle: number): "horizontal" | "vertical" {
  const normal = getDividerNormal(angle);
  const horizontalWeight = Math.abs(normal.x);

  // Keep horizontal dragging intuitive through steep diagonals; only switch
  // to vertical once the divider is clearly closer to horizontal.
  return horizontalWeight >= 0.5 ? "horizontal" : "vertical";
}

/**
 * The central handle and rotation anchor sit at the divider's pivot. Keeping
 * the anchor on the line centre avoids the handle jumping between axes while
 * the divider rotates.
 */
export function getDividerHandlePoint(
  width: number,
  height: number,
  position: number,
  angle: number,
): SplitPoint {
  return getDividerPivot(width, height, position, angle);
}

export function getDividerDragDelta(angle: number, deltaX: number, deltaY: number) {
  const normal = getDividerNormal(angle);

  return getDividerDragAxis(angle) === "horizontal"
    ? deltaX * normal.x
    : deltaY * normal.y;
}
