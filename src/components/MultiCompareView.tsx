import { memo, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FlipHorizontal,
  FlipVertical,
  Grid3X3,
  Maximize,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import { useI18n } from "@/useI18n";
import { useFrameScheduler } from "@/hooks/useFrameScheduler";
import type { ImageMetadata } from "@/hooks/useImageMetadata";
import type { LocalImage } from "@/types";
import { haveSameDisplayImages } from "@/utils/imageDisplay";
import {
  clampZoom,
  composeTransforms,
  DEFAULT_TRANSFORM,
  type TransformState,
  zoomAtPoint,
} from "@/utils/imageTransforms";
import {
  getRotationDegrees,
  getTransformKeyboardAction,
  isTextEditingTarget,
} from "@/utils/viewerKeyboard";
import {
  getPreferredMultiGridColumns,
  getResponsiveMultiGridColumns,
} from "@/utils/multiGridLayout";
import FileNameToggle from "./FileNameToggle";
import ImageInfoOverlay from "./ImageInfoOverlay";

type DragState = {
  imageId: string;
  local: boolean;
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
};

type Props = {
  images: LocalImage[];
  metadata: Record<string, ImageMetadata>;
  selectedImageId: string | null;
  showFileNames: boolean;
  onToggleFileNames: () => void;
  onSelectImage: (imageId: string) => void;
  onOpenImage: (imageId: string) => void;
  onImageLoadError?: (imageId: string) => void;
};

type PendingDragUpdate = {
  imageId: string;
  local: boolean;
  x: number;
  y: number;
};

function MultiCompareView({
  images,
  metadata,
  selectedImageId,
  showFileNames,
  onToggleFileNames,
  onSelectImage,
  onOpenImage,
  onImageLoadError,
}: Props) {
  const { t } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const movedRef = useRef(false);

  const dragRef = useRef<DragState | null>(null);

  const [globalTransform, setGlobalTransform] =
    useState<TransformState>(DEFAULT_TRANSFORM);

  const [localTransforms, setLocalTransforms] = useState<Record<string, TransformState>>(
    {},
  );
  const undoStackRef = useRef<
    Array<{
      globalTransform: TransformState;
      localTransforms: Record<string, TransformState>;
    }>
  >([]);

  const [dragging, setDragging] = useState<{
    imageId: string;
    local: boolean;
  } | null>(null);

  const applyDragUpdate = (update: PendingDragUpdate) => {
    if (update.local) {
      setLocalTransforms((currentTransforms) => {
        const current = currentTransforms[update.imageId] ?? DEFAULT_TRANSFORM;

        return {
          ...currentTransforms,
          [update.imageId]: {
            ...current,
            x: update.x,
            y: update.y,
          },
        };
      });
      return;
    }

    setGlobalTransform((current) => ({
      ...current,
      x: update.x,
      y: update.y,
    }));
  };
  const { schedule: scheduleDragUpdate, flush: flushDragUpdate } =
    useFrameScheduler(applyDragUpdate);

  function getLocalTransform(imageId: string) {
    return localTransforms[imageId] ?? DEFAULT_TRANSFORM;
  }

  /*
   * 使用原生非被动 wheel 监听器：
   *
   * 普通滚轮：页面正常滚动；
   * Ctrl/Cmd + 滚轮：所有图片同步缩放；
   * Alt + 滚轮：只缩放当前图片。
   */
  useEffect(() => {
    const root = rootRef.current;

    if (!root) {
      return;
    }

    const wheelRoot = root;

    function handleWheel(event: globalThis.WheelEvent) {
      const target = event.target;

      if (!(target instanceof Element)) {
        return;
      }

      const imageArea = target.closest<HTMLElement>(".multi-compare-image-area");

      if (imageArea && !wheelRoot.contains(imageArea)) {
        return;
      }

      const isLocalZoom = event.altKey;
      const isGlobalZoom = event.ctrlKey || event.metaKey;

      /*
       * 没有按 Ctrl、Cmd 或 Alt 时，
       * 不拦截滚轮，让多图页面正常上下滚动。
       */
      if (!isLocalZoom && !isGlobalZoom) {
        return;
      }

      if (isLocalZoom && !imageArea) {
        return;
      }

      const imageId = imageArea?.dataset.imageId;

      if (isLocalZoom && !imageId) {
        return;
      }

      event.preventDefault();

      const zoomStep = event.deltaY < 0 ? 10 : -10;
      const areaRect = (imageArea ?? wheelRoot).getBoundingClientRect();

      const pointerX = event.clientX - (areaRect.left + areaRect.width / 2);

      const pointerY = event.clientY - (areaRect.top + areaRect.height / 2);

      if (isLocalZoom && imageId) {
        setLocalTransforms((currentTransforms) => {
          const current = currentTransforms[imageId] ?? DEFAULT_TRANSFORM;

          const nextZoom = clampZoom(current.zoom + zoomStep);

          if (nextZoom === current.zoom) {
            return currentTransforms;
          }

          return {
            ...currentTransforms,
            [imageId]: zoomAtPoint(current, nextZoom, pointerX, pointerY),
          };
        });

        return;
      }

      setGlobalTransform((current) => {
        const nextZoom = clampZoom(current.zoom + zoomStep);

        if (nextZoom === current.zoom) {
          return current;
        }

        return zoomAtPoint(current, nextZoom, pointerX, pointerY);
      });
    }

    wheelRoot.addEventListener("wheel", handleWheel, {
      passive: false,
    });

    return () => {
      wheelRoot.removeEventListener("wheel", handleWheel);
    };
  }, []);

  function changeGlobalZoom(step: number) {
    setGlobalTransform((current) => ({
      ...current,
      zoom: clampZoom(current.zoom + step),
    }));
  }

  function pushMultiUndo() {
    undoStackRef.current.push({
      globalTransform: { ...globalTransform },
      localTransforms: { ...localTransforms },
    });

    if (undoStackRef.current.length > 30) {
      undoStackRef.current.shift();
    }
  }

  function undoMultiReset() {
    const snapshot = undoStackRef.current.pop();

    if (!snapshot) {
      return;
    }

    setGlobalTransform(snapshot.globalTransform);
    setLocalTransforms(snapshot.localTransforms);
    setDragging(null);
    dragRef.current = null;
  }

  function resetAllTransforms() {
    pushMultiUndo();
    setGlobalTransform(DEFAULT_TRANSFORM);
    setLocalTransforms({});
    setDragging(null);
    dragRef.current = null;
  }

  function resetGlobalTransform() {
    pushMultiUndo();
    setGlobalTransform(DEFAULT_TRANSFORM);
  }

  function fitGlobalTransform() {
    pushMultiUndo();
    setGlobalTransform((current) => ({
      ...current,
      zoom: 100,
      x: 0,
      y: 0,
    }));
  }

  function rotateAllImages(degrees = 90) {
    setGlobalTransform((current) => ({
      ...current,
      rotation: (current.rotation + degrees + 360) % 360,
    }));
  }

  function toggleGlobalFlip(axis: "x" | "y") {
    setGlobalTransform((current) => ({
      ...current,
      ...(axis === "x" ? { flipX: !current.flipX } : { flipY: !current.flipY }),
    }));
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (isTextEditingTarget(event.target)) {
        return;
      }

      const action = getTransformKeyboardAction(event.key, {
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
      });

      if (!action) {
        return;
      }

      event.preventDefault();

      if (action === "zoom-in" || action === "zoom-out") {
        const step = action === "zoom-in" ? 10 : -10;

        setGlobalTransform((current) => ({
          ...current,
          zoom: clampZoom(current.zoom + step),
        }));
        return;
      }

      if (action === "undo") {
        undoMultiReset();
        return;
      }

      if (action === "flip-horizontal") {
        toggleGlobalFlip("x");
        return;
      }

      if (action === "flip-vertical") {
        toggleGlobalFlip("y");
        return;
      }

      if (action === "rotate-clockwise" || action === "rotate-counter-clockwise") {
        const degrees = getRotationDegrees(event);
        const step = action === "rotate-clockwise" ? degrees : -degrees;

        setGlobalTransform((current) => ({
          ...current,
          rotation: (current.rotation + step + 360) % 360,
        }));
        return;
      }

      if (action === "fit-view") {
        fitGlobalTransform();
        return;
      }

      if (action === "reset-all") {
        resetAllTransforms();
        return;
      }

      if (action === "reset-view") {
        resetGlobalTransform();
        return;
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    globalTransform,
    localTransforms,
    fitGlobalTransform,
    resetAllTransforms,
    resetGlobalTransform,
    undoMultiReset,
  ]);

  useEffect(() => {
    undoStackRef.current = [];
  }, [images]);

  useEffect(() => {
    const root = rootRef.current;

    if (!root) {
      return;
    }

    function updateWidth(width = root?.clientWidth ?? 0) {
      setContainerWidth(width);
    }

    function handleWindowResize() {
      updateWidth();
    }

    updateWidth();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", handleWindowResize);

      return () => {
        window.removeEventListener("resize", handleWindowResize);
      };
    }

    const observer = new ResizeObserver((entries) => {
      updateWidth(entries[0]?.contentRect.width);
    });

    observer.observe(root);

    return () => observer.disconnect();
  }, []);

  function resetLocalTransform(imageId: string) {
    pushMultiUndo();
    const globalScale = globalTransform.zoom / 100;

    /*
     * 当全局状态本身已经是默认值时，
     * 直接删除单图校准数据即可。
     */
    const isGlobalDefault =
      globalTransform.zoom === 100 &&
      globalTransform.x === 0 &&
      globalTransform.y === 0 &&
      globalTransform.rotation === 0;

    if (isGlobalDefault) {
      setLocalTransforms((currentTransforms) => {
        const nextTransforms = { ...currentTransforms };

        delete nextTransforms[imageId];

        return nextTransforms;
      });

      return;
    }

    /*
     * 当前图片最终状态的计算方式是：
     *
     * 最终缩放 = 全局缩放 × 单图缩放
     * 最终位置 = 全局位置 + 单图位置 × 全局缩放
     *
     * 因此这里设置反向补偿值，
     * 让当前图片在全局缩放、平移存在时，
     * 仍然单独恢复到 100% 和中心位置。
     */
    setLocalTransforms((currentTransforms) => ({
      ...currentTransforms,
      [imageId]: {
        zoom: 10000 / globalTransform.zoom,
        x: -globalTransform.x / globalScale,
        y: -globalTransform.y / globalScale,
        rotation: (360 - globalTransform.rotation) % 360,
        flipX: false,
        flipY: false,
      },
    }));
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>, imageId: string) {
    if (event.button !== 0) {
      return;
    }

    event.preventDefault();

    movedRef.current = false;
    const local = event.altKey;

    const startTransform = local ? getLocalTransform(imageId) : globalTransform;

    dragRef.current = {
      imageId,
      local,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: startTransform.x,
      originY: startTransform.y,
    };

    setDragging({
      imageId,
      local,
    });

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    event.preventDefault();

    const moveX = event.clientX - drag.startX;
    const moveY = event.clientY - drag.startY;

    if (Math.abs(moveX) > 3 || Math.abs(moveY) > 3) {
      movedRef.current = true;
    }

    scheduleDragUpdate({
      imageId: drag.imageId,
      local: drag.local,
      x: drag.originX + moveX,
      y: drag.originY + moveY,
    });
  }

  function stopPointerDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) {
      return;
    }

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    flushDragUpdate();
    dragRef.current = null;
    setDragging(null);
  }

  function handleDoubleClick(event: React.MouseEvent<HTMLDivElement>, imageId: string) {
    event.preventDefault();
    event.stopPropagation();

    if (event.altKey) {
      resetLocalTransform(imageId);
      return;
    }

    onOpenImage(imageId);
  }

  if (images.length < 3) {
    return (
      <div className="multi-compare-warning">
        <Grid3X3 size={46} />
        <h2>{t("multiCompareMinImages")}</h2>
        <p>{t("multiCompareUsageHint")}</p>
      </div>
    );
  }

  const toolbarCenterTarget =
    typeof document !== "undefined"
      ? document.getElementById("viewer-toolbar-center")
      : null;

  const preferredColumns = getPreferredMultiGridColumns(images.length);
  const columns = getResponsiveMultiGridColumns(images.length, containerWidth);
  const rows = Math.max(1, Math.ceil(images.length / columns));
  const gridStyle = {
    "--multi-grid-columns": columns,
  } as React.CSSProperties;

  return (
    <>
      {/* 中间区域：多图缩放和复位控件 */}
      {toolbarCenterTarget &&
        createPortal(
          <div className="multi-compare-toolbar-actions multi-toolbar-portal-controls">
            <button
              type="button"
              title={`${t("zoomOutAllImages")} · -`}
              aria-label={t("zoomOutAllImages")}
              onClick={() => changeGlobalZoom(-10)}
            >
              <Minus size={16} />
            </button>

            <button
              type="button"
              className="multi-zoom-value"
              title={`${t("resetAllTransforms")} · 0 (${globalTransform.zoom}% · ${globalTransform.rotation}°)`}
              aria-label={`${t("globalZoomLevel")}: ${globalTransform.zoom}%, ${t("rotationAngle")}: ${globalTransform.rotation}°`}
              aria-live="polite"
              aria-atomic="true"
              onClick={() => setGlobalTransform(DEFAULT_TRANSFORM)}
            >
              {globalTransform.zoom}% · {globalTransform.rotation}°
            </button>

            <button
              type="button"
              title={`${t("zoomInAllImages")} · +`}
              aria-label={t("zoomInAllImages")}
              onClick={() => changeGlobalZoom(10)}
            >
              <Plus size={16} />
            </button>

            <FileNameToggle showFileNames={showFileNames} onToggle={onToggleFileNames} />

            <button
              type="button"
              className={`transform-action-button transform-mirror-button${globalTransform.flipX ? " is-active" : ""}`}
              title={`${t("mirrorHorizontal")} · D`}
              aria-label={t("mirrorHorizontal")}
              aria-pressed={globalTransform.flipX}
              onClick={() => toggleGlobalFlip("x")}
            >
              <FlipHorizontal size={16} />
              <span>{t("mirrorHorizontalShort")}</span>
            </button>
            <button
              type="button"
              className={`transform-action-button transform-mirror-button${globalTransform.flipY ? " is-active" : ""}`}
              title={`${t("mirrorVertical")} · Ctrl+D`}
              aria-label={t("mirrorVertical")}
              aria-pressed={globalTransform.flipY}
              onClick={() => toggleGlobalFlip("y")}
            >
              <FlipVertical size={16} />
              <span>{t("mirrorVerticalShort")}</span>
            </button>
            <button
              type="button"
              className="transform-action-button transform-rotate-button"
              title={`${t("rotateCounterClockwise")} 90° · Alt+R`}
              aria-label={`${t("rotateCounterClockwise")} 90°`}
              onClick={() => rotateAllImages(-90)}
            >
              <RotateCcw size={16} />
              <span>-90°</span>
            </button>
            <button
              type="button"
              className="transform-action-button transform-rotate-button"
              title={`${t("rotateAllImages")} · R / Shift+R 45° / Ctrl+R 180°`}
              aria-label={t("rotateAllImages")}
              onClick={() => rotateAllImages(90)}
            >
              <RotateCw size={16} />
              <span>{t("rotate90")}</span>
            </button>
            <button
              type="button"
              className="transform-action-button transform-fit-button"
              title={`${t("fitToWindow")} · F`}
              aria-label={t("fitToWindow")}
              onClick={fitGlobalTransform}
            >
              <Maximize size={16} />
              <span>{t("fitToWindow")}</span>
            </button>
            <button
              type="button"
              className="transform-action-button transform-reset-button"
              title={`${t("resetAllTitle")} · Ctrl+M`}
              aria-label={t("resetAllTitle")}
              onClick={resetAllTransforms}
            >
              <RefreshCw size={16} />
              <span>{t("resetAll")}</span>
            </button>
          </div>,
          toolbarCenterTarget,
        )}

      <div className="multi-compare-shell" ref={rootRef}>
        <div
          className={
            dragging
              ? "grid-view multi-compare-view is-transforming"
              : "grid-view multi-compare-view"
          }
          data-layout-columns={columns}
          data-layout-rows={rows}
          data-preferred-columns={preferredColumns}
          style={gridStyle}
        >
          {images.map((image) => {
            const local = getLocalTransform(image.id);

            const finalTransform = composeTransforms(globalTransform, local);

            const info = metadata[image.id];
            const normalizedRotation = ((finalTransform.rotation % 360) + 360) % 360;
            const quarterTurn = normalizedRotation === 90 || normalizedRotation === 270;
            const aspectRatio = info
              ? quarterTurn
                ? `${info.height} / ${info.width}`
                : `${info.width} / ${info.height}`
              : "3 / 2";

            const hasLocalAdjustment =
              local.zoom !== 100 ||
              local.x !== 0 ||
              local.y !== 0 ||
              local.rotation !== 0;

            const isLocalDragging = dragging?.imageId === image.id && dragging.local;

            return (
              <div
                className={[
                  "grid-card",
                  "multi-compare-card",
                  image.id === selectedImageId ? "is-selected" : "",
                  hasLocalAdjustment || isLocalDragging ? "is-local-adjusting" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                key={image.id}
              >
                <div
                  className="grid-image-area multi-compare-image-area"
                  data-image-id={image.id}
                  style={{ aspectRatio }}
                  onPointerDown={(event) => handlePointerDown(event, image.id)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={stopPointerDrag}
                  onPointerCancel={stopPointerDrag}
                  onClick={() => {
                    if (!movedRef.current) {
                      onSelectImage(image.id);
                    }
                  }}
                  onDoubleClick={(event) => handleDoubleClick(event, image.id)}
                >
                  <img
                    src={image.url}
                    alt={image.name}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    onError={() => onImageLoadError?.(image.id)}
                    style={{
                      transform: `translate(${finalTransform.x}px, ${finalTransform.y}px) scale(${finalTransform.zoom}) rotate(${finalTransform.rotation}deg) scaleX(${finalTransform.flipX ? -1 : 1}) scaleY(${finalTransform.flipY ? -1 : 1})`,
                    }}
                  />

                  <span
                    className={
                      hasLocalAdjustment
                        ? "multi-local-zoom"
                        : "multi-local-zoom is-default"
                    }
                  >
                    {t("singleImageZoom")} {local.zoom}%
                  </span>

                  {showFileNames && (
                    <ImageInfoOverlay
                      image={image}
                      metadata={metadata[image.id]}
                      className="grid-card-name"
                      variant="compact"
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

export default memo(MultiCompareView, (previous, next) => {
  return (
    haveSameDisplayImages(previous.images, next.images) &&
    previous.showFileNames === next.showFileNames &&
    previous.metadata === next.metadata &&
    previous.selectedImageId === next.selectedImageId &&
    previous.onSelectImage === next.onSelectImage &&
    previous.onOpenImage === next.onOpenImage &&
    previous.onToggleFileNames === next.onToggleFileNames &&
    previous.onImageLoadError === next.onImageLoadError
  );
});
