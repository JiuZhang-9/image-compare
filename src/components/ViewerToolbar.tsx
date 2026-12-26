import {
  FlipHorizontal,
  FlipVertical,
  Grid3X3,
  Image as ImageIcon,
  Maximize,
  RefreshCcw,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { ViewMode } from "@/types";
import { useI18n } from "@/useI18n";
import FileNameToggle from "./FileNameToggle";

type Props = {
  viewMode: ViewMode;
  zoom: number;
  rotation: number;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onReset: () => void;
  onRotate: () => void;
  onRotateCounterClockwise: () => void;
  onFit: () => void;
  flipX: boolean;
  flipY: boolean;
  onFlipHorizontal: () => void;
  onFlipVertical: () => void;
  showFileNames: boolean;
  onToggleFileNames: () => void;
};

export default function ViewerToolbar({
  viewMode,
  zoom,
  rotation,
  onZoomOut,
  onZoomIn,
  onReset,
  onRotate,
  onRotateCounterClockwise,
  onFit,
  flipX,
  flipY,
  onFlipHorizontal,
  onFlipVertical,
  showFileNames,
  onToggleFileNames,
}: Props) {
  const { t } = useI18n();

  return (
    <div className="viewer-toolbar">
      <div className="current-mode">
        {viewMode === "single" && (
          <>
            <ImageIcon size={17} />
            <span>{t("singleView")}</span>
          </>
        )}

        {viewMode === "grid" && (
          <>
            <Grid3X3 size={17} />
            <span>{t("gridView")}</span>
          </>
        )}
      </div>

      <div id="viewer-toolbar-center" className="viewer-toolbar-center" />
      <div id="viewer-toolbar-actions" className="viewer-toolbar-actions" />

      <div
        className={
          viewMode === "single" ? "zoom-controls" : "zoom-controls grid-hidden-controls"
        }
      >
        <div className="zoom-cluster">
          <button
            type="button"
            onClick={onZoomOut}
            title={`${t("zoomOut")} · - / Ctrl+Q`}
            aria-label={t("zoomOut")}
          >
            <ZoomOut size={15} />
          </button>

          <button
            type="button"
            className="zoom-value"
            onClick={onReset}
            title={`${t("resetView")} · 0 (${zoom}% · ${rotation}°)`}
            aria-label={`${t("resetView")}: ${t("zoomLabel")} ${zoom}%, ${t("rotationAngle")} ${rotation}°`}
            aria-live="polite"
            aria-atomic="true"
          >
            {zoom}% · {rotation}°
          </button>

          <button
            type="button"
            onClick={onZoomIn}
            title={`${t("zoomIn")} · + / Ctrl+E`}
            aria-label={t("zoomIn")}
          >
            <ZoomIn size={15} />
          </button>
        </div>

        {viewMode === "single" && (
          <FileNameToggle showFileNames={showFileNames} onToggle={onToggleFileNames} />
        )}

        {viewMode === "single" && (
          <button
            type="button"
            className="transform-action-button transform-rotate-button"
            onClick={onRotateCounterClockwise}
            title={`${t("rotateCounterClockwise")} 90° · Alt+R`}
            aria-label={`${t("rotateCounterClockwise")} 90°`}
          >
            <RotateCcw size={16} />
            <span>-90°</span>
          </button>
        )}

        {viewMode === "single" && (
          <button
            type="button"
            className="transform-action-button transform-rotate-button"
            onClick={onRotate}
            title={`${t("rotateClockwise")} 90° · R / Shift+R 45° / Ctrl+R 180°`}
            aria-label={`${t("rotateClockwise")} 90°`}
          >
            <RotateCw size={16} />
            <span>{t("rotate90")}</span>
          </button>
        )}

        {viewMode === "single" && (
          <button
            type="button"
            className={`transform-action-button transform-mirror-button${flipX ? " is-active" : ""}`}
            onClick={onFlipHorizontal}
            title={`${t("mirrorHorizontal")} · D`}
            aria-label={t("mirrorHorizontal")}
            aria-pressed={flipX}
          >
            <FlipHorizontal size={16} />
            <span>{t("mirrorHorizontalShort")}</span>
          </button>
        )}

        {viewMode === "single" && (
          <button
            type="button"
            className={`transform-action-button transform-mirror-button${flipY ? " is-active" : ""}`}
            onClick={onFlipVertical}
            title={`${t("mirrorVertical")} · Ctrl+D`}
            aria-label={t("mirrorVertical")}
            aria-pressed={flipY}
          >
            <FlipVertical size={16} />
            <span>{t("mirrorVerticalShort")}</span>
          </button>
        )}

        <button
          type="button"
          className="transform-action-button transform-fit-button"
          onClick={onFit}
          title={`${t("fitToWindow")} · F`}
          aria-label={t("fitToWindow")}
        >
          <Maximize size={17} />
          <span>{t("fitToWindow")}</span>
        </button>

        <button
          type="button"
          className="transform-action-button transform-reset-button"
          onClick={onReset}
          title={`${t("resetTransformTitle")} · 0`}
          aria-label={t("resetTransformTitle")}
        >
          <RefreshCcw size={16} />
          <span>{t("resetTransformShort")}</span>
        </button>
      </div>
    </div>
  );
}
