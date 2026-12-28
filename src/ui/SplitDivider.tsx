import {
  useEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import {
  applyDividerPositionDrag,
  applyDividerRotationDrag,
  clamp,
  getDividerDragCursor,
  getDividerDragAxis,
  getDividerDragDelta,
  getDividerDragMode,
  getDividerHandlePoint,
  getDividerPivot,
  getDividerPositionFromPoint,
  getDividerProjection,
  normalizeAngleDelta,
  type SplitPoint,
} from "@/utils/splitGeometry";
import { cn } from "./cn";

type DividerSize = {
  width: number;
  height: number;
};

type SplitDividerProps = {
  containerRef: RefObject<HTMLElement | null>;
  containerSize?: DividerSize;
  value: number;
  onChange: (value: number) => void;
  onChangeEnd?: () => void;
  angle?: number;
  onAngleChange?: (angle: number) => void;
  onAngleChangeEnd?: () => void;
  pivot?: SplitPoint;
  onPivotChange?: (pivot: SplitPoint) => void;
  onPivotChangeEnd?: () => void;
  label: string;
  rotateLabel?: string;
  min?: number;
  max?: number;
  minAngle?: number;
  maxAngle?: number;
  className?: string;
};

function angleFromPointer(
  pivotX: number,
  pivotY: number,
  clientX: number,
  clientY: number,
  end: "top" | "bottom",
) {
  const deltaX = clientX - pivotX;
  const deltaY = clientY - pivotY;
  const radians =
    end === "top" ? Math.atan2(deltaX, -deltaY) : Math.atan2(-deltaX, deltaY);

  return (radians * 180) / Math.PI;
}

function ArcIcon({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className={flip ? "rotate-180" : undefined}
    >
      <path d="M2.5 8.5a4.6 4.6 0 0 1 8-3" stroke="currentColor" strokeWidth="1.2" />
      <path d="M10.5 2.6v3h-3" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function SplitDivider({
  containerRef,
  containerSize,
  value,
  onChange,
  onChangeEnd,
  angle = 0,
  onAngleChange,
  onAngleChangeEnd,
  pivot: pivotOverride,
  onPivotChange,
  onPivotChangeEnd,
  label,
  rotateLabel = "Rotate divider",
  min = 0,
  max = 100,
  minAngle = -90,
  maxAngle = 90,
  className,
}: SplitDividerProps) {
  const separatorRef = useRef<HTMLDivElement>(null);
  const valueRef = useRef(value);
  const angleRef = useRef(angle);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    angleRef.current = angle;
  }, [angle]);

  const width = containerSize?.width ?? 0;
  const height = containerSize?.height ?? 0;
  const radius = Math.min(width, height) > 0 ? Math.min(width, height) * 0.36 : 120;
  const lineLength = Math.hypot(width, height) + 64 || 800;
  const pivot =
    pivotOverride ??
    (width > 0 && height > 0
      ? getDividerPivot(width, height, value, angle)
      : { x: width / 2, y: height / 2 });
  const barHorizontal =
    Math.abs(Math.sin((angle * Math.PI) / 180)) >
    Math.abs(Math.cos((angle * Math.PI) / 180));
  const dragHorizontal = getDividerDragAxis(angle) === "horizontal";
  const dragCursor = getDividerDragCursor(angle);

  const handlePositionPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey) {
      return;
    }

    const container = containerRef.current;

    if (!container) {
      return;
    }

    const rect = container.getBoundingClientRect();

    if (rect.width === 0) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    separatorRef.current?.focus({ preventScroll: true });

    if (onPivotChange) {
      let axis = event.shiftKey ? "vertical" : "horizontal";
      let anchorX = event.clientX;
      let anchorY = event.clientY;
      let anchorPivot = {
        ...(pivotOverride ?? {
          x: rect.width / 2,
          y: rect.height / 2,
        }),
      };
      let currentPivot = { ...anchorPivot };

      const onMove = (moveEvent: globalThis.PointerEvent) => {
        const nextAxis = moveEvent.shiftKey ? "vertical" : "horizontal";

        if (nextAxis !== axis) {
          axis = nextAxis;
          anchorX = moveEvent.clientX;
          anchorY = moveEvent.clientY;
          anchorPivot = { ...currentPivot };
        }

        const next = {
          x:
            axis === "horizontal"
              ? clamp(anchorPivot.x + moveEvent.clientX - anchorX, 0, rect.width)
              : currentPivot.x,
          y:
            axis === "vertical"
              ? clamp(anchorPivot.y + moveEvent.clientY - anchorY, 0, rect.height)
              : currentPivot.y,
        };

        currentPivot = next;
        onPivotChange(next);
      };

      const stop = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", stop);
        window.removeEventListener("pointercancel", stop);
        onPivotChangeEnd?.();
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", stop);
      window.addEventListener("pointercancel", stop);
      return;
    }

    const projection = getDividerProjection(rect.width, rect.height, angleRef.current);
    const initial = getDividerPositionFromPoint(
      rect.width,
      rect.height,
      angleRef.current,
      event.clientX - rect.left,
      event.clientY - rect.top,
      min,
      max,
    );

    valueRef.current = initial;
    onChange(initial);

    let mode = getDividerDragMode(event);
    let anchorValue = initial;
    let anchorX = event.clientX;
    let anchorY = event.clientY;

    const onMove = (moveEvent: globalThis.PointerEvent) => {
      const nextMode = getDividerDragMode(moveEvent);

      if (nextMode !== mode) {
        mode = nextMode;
        anchorValue = valueRef.current;
        anchorX = moveEvent.clientX;
        anchorY = moveEvent.clientY;
      }

      const delta = getDividerDragDelta(
        angleRef.current,
        moveEvent.clientX - anchorX,
        moveEvent.clientY - anchorY,
      );
      const next = applyDividerPositionDrag({
        mode,
        anchorValue,
        delta,
        projection,
        min,
        max,
      });

      valueRef.current = next;
      onChange(next);
    };

    const stop = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      onChangeEnd?.();
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  };

  const handleRotatePointerDown = (
    event: PointerEvent<HTMLDivElement>,
    end: "top" | "bottom",
  ) => {
    if (event.button !== 0) {
      return;
    }

    const container = containerRef.current;

    if (!container || !onAngleChange) {
      return;
    }

    const rect = container.getBoundingClientRect();

    if (rect.width === 0) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.focus({ preventScroll: true });

    const pivotPoint =
      pivotOverride ??
      getDividerHandlePoint(rect.width, rect.height, valueRef.current, angleRef.current);
    const pivotX = rect.left + pivotPoint.x;
    const pivotY = rect.top + pivotPoint.y;
    let mode = getDividerDragMode(event);
    let anchorAngle = angleRef.current;
    let startPointer = angleFromPointer(
      pivotX,
      pivotY,
      event.clientX,
      event.clientY,
      end,
    );

    const onMove = (moveEvent: globalThis.PointerEvent) => {
      const pointerAngle = angleFromPointer(
        pivotX,
        pivotY,
        moveEvent.clientX,
        moveEvent.clientY,
        end,
      );
      const nextMode = getDividerDragMode(moveEvent);

      if (nextMode !== mode) {
        mode = nextMode;
        anchorAngle = angleRef.current;
        startPointer = pointerAngle;
      }

      const delta = normalizeAngleDelta(pointerAngle - startPointer);
      const next = applyDividerRotationDrag({
        mode,
        anchorAngle,
        delta,
        min: minAngle,
        max: maxAngle,
      });

      angleRef.current = next;
      onAngleChange(next);
    };

    const stop = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      onAngleChangeEnd?.();
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  };

  const handlePositionKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (onPivotChange) {
      if (
        event.key !== "ArrowLeft" &&
        event.key !== "ArrowRight" &&
        event.key !== "ArrowUp" &&
        event.key !== "ArrowDown"
      ) {
        return;
      }

      event.preventDefault();
      const stepPercent = event.ctrlKey || event.metaKey ? 10 : 2;
      const current = pivotOverride ?? {
        x: width / 2,
        y: height / 2,
      };
      const stepX = (stepPercent / 100) * width;
      const stepY = (stepPercent / 100) * height;

      onPivotChange({
        x:
          event.key === "ArrowLeft"
            ? clamp(current.x - stepX, 0, width || current.x)
            : event.key === "ArrowRight"
              ? clamp(current.x + stepX, 0, width || current.x)
              : current.x,
        y:
          event.key === "ArrowUp"
            ? clamp(current.y - stepY, 0, height || current.y)
            : event.key === "ArrowDown"
              ? clamp(current.y + stepY, 0, height || current.y)
              : current.y,
      });
      onPivotChangeEnd?.();
      return;
    }

    const decrementKey = dragHorizontal ? "ArrowLeft" : "ArrowUp";
    const incrementKey = dragHorizontal ? "ArrowRight" : "ArrowDown";

    if (event.key !== decrementKey && event.key !== incrementKey) {
      return;
    }

    event.preventDefault();
    const direction = event.key === incrementKey ? 1 : -1;
    const step = event.ctrlKey || event.metaKey ? 10 : event.shiftKey ? 1 : 2;
    onChange(clamp(value + direction * step, min, max));
    onChangeEnd?.();
  };

  const handleRotateKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!onAngleChange) {
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      onAngleChange(0);
      onAngleChangeEnd?.();
      return;
    }

    if (
      event.key !== "ArrowLeft" &&
      event.key !== "ArrowRight" &&
      event.key !== "ArrowUp" &&
      event.key !== "ArrowDown"
    ) {
      return;
    }

    event.preventDefault();
    const direction = event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : -1;
    const step = event.ctrlKey || event.metaKey ? 15 : event.shiftKey ? 1 : 5;
    onAngleChange(clamp(angle + direction * step, minAngle, maxAngle));
    onAngleChangeEnd?.();
  };

  return (
    <div className={cn("pointer-events-none absolute inset-0 z-20", className)}>
      <div
        className="absolute h-0 w-0"
        style={{
          left: width > 0 ? `${pivot.x}px` : `${value}%`,
          top: height > 0 ? `${pivot.y}px` : "50%",
          transform: `rotate(${angle}deg)`,
        }}
      >
        <span
          className="split-divider-line absolute left-0 -translate-x-1/2"
          style={{ top: -lineLength / 2, height: lineLength }}
          aria-hidden="true"
        />

        <div
          className="pointer-events-auto absolute left-0 w-6 -translate-x-1/2 touch-none"
          style={{
            top: -lineLength / 2,
            height: lineLength,
            cursor: dragCursor,
          }}
          onPointerDown={handlePositionPointerDown}
          aria-hidden="true"
        />

        <div
          ref={separatorRef}
          role="separator"
          aria-orientation={barHorizontal ? "horizontal" : "vertical"}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={Math.round(value)}
          aria-label={label}
          tabIndex={0}
          onPointerDown={handlePositionPointerDown}
          onKeyDown={handlePositionKeyDown}
          className="split-divider-handle pointer-events-auto absolute top-0 left-0 grid size-7 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center"
          style={{ cursor: onPivotChange ? "move" : dragCursor }}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 15 15"
            fill="none"
            aria-hidden="true"
            style={{ transform: `rotate(${-angle}deg)` }}
          >
            <path
              d="M5.5 2.5L1.5 7.5l4 5M9.5 2.5l4 5-4 5"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="square"
            />
          </svg>
        </div>

        {(["top", "bottom"] as const).map((end) => (
          <div
            key={end}
            role="slider"
            aria-orientation="horizontal"
            aria-valuemin={minAngle}
            aria-valuemax={maxAngle}
            aria-valuenow={Math.round(angle)}
            aria-valuetext={`${Math.round(angle)}°`}
            aria-label={rotateLabel}
            tabIndex={0}
            title={rotateLabel}
            onPointerDown={(event) => handleRotatePointerDown(event, end)}
            onKeyDown={handleRotateKeyDown}
            className="split-divider-arc pointer-events-auto absolute left-0 grid size-6 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none place-items-center active:cursor-grabbing"
            style={{ top: end === "top" ? -radius : radius }}
          >
            <span style={{ transform: `rotate(${-angle}deg)` }}>
              <ArcIcon flip={end === "bottom"} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
