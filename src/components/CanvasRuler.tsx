import { getDividerTopIntersectionX } from "@/utils/splitGeometry";

type CanvasRulerProps = {
  cursorActive: boolean;
  width: number;
  height: number;
  angle: number;
  pivot: { x: number; y: number };
};

const LABELS = [
  { text: "0", left: "2px", edge: "start" },
  { text: "25", left: "25%", edge: "center" },
  { text: "50", left: "50%", edge: "center" },
  { text: "75", left: "75%", edge: "center" },
  { text: "100", left: "calc(100% - 2px)", edge: "end" },
] as const;

export function CanvasRuler({
  cursorActive,
  width,
  height,
  angle,
  pivot,
}: CanvasRulerProps) {
  const showCursor = cursorActive && width > 0 && height > 0;
  const cursorX = showCursor
    ? getDividerTopIntersectionX(width, height, angle, {
        x: pivot.x * width,
        y: pivot.y * height,
      })
    : 0;

  return (
    <div className="canvas-ruler" aria-hidden="true" data-testid="canvas-ruler">
      {LABELS.map((label) => (
        <span
          key={label.text}
          className={`canvas-ruler-label is-${label.edge}`}
          style={{ left: label.left }}
        >
          {label.text}
        </span>
      ))}
      {showCursor ? (
        <span
          className="canvas-ruler-cursor"
          data-testid="canvas-ruler-cursor"
          style={{ left: `${cursorX}px` }}
        />
      ) : null}
    </div>
  );
}
