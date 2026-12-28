import {
  useCallback,
  useEffect,
  memo,
  useRef,
  useState,
  type SetStateAction,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeftRight,
  Columns2,
  Download,
  Film,
  FlipHorizontal,
  FlipVertical,
  Layers3,
  Maximize,
  Minus,
  Plus,
  RefreshCcw,
  RefreshCcwDot,
  RefreshCw,
  RotateCcw,
  RotateCw,
  SeparatorHorizontal,
} from "lucide-react";
import { useI18n } from "@/useI18n";
import { useElementSize } from "@/hooks/useElementSize";
import { useFrameScheduler } from "@/hooks/useFrameScheduler";
import type { ImageMetadata } from "@/hooks/useImageMetadata";
import type { LocalImage } from "@/types";
import { hasSameDisplayImage } from "@/utils/imageDisplay";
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
  applyDividerRotationDrag,
  clamp,
  getDividerDragCursor,
  getDividerDragMode,
  getDividerTopIntersectionX,
  getOverlayClipPath,
  type DividerDragMode,
} from "@/utils/splitGeometry";
import { Button, Dialog, SplitDivider } from "@/ui";
import {
  canvasToPngBlob,
  chooseExportPath,
  createComparisonCanvas,
  createComparisonGif,
  createComparisonVideo,
  getExportFileName,
  loadComparisonImages,
  saveExportBlob,
  writeExportBlobToPath,
  type AnimationFormat,
  type ExportBackground,
  type ExportLayout,
  type ExportNamePosition,
} from "@/utils/exportComparison";
import { openLocalPath, showLocalPathInFolder } from "@/utils/imageClipboard";
import {
  DEFAULT_EXPORT_SETTINGS,
  ExportDialog,
  type ExportSettings,
} from "./ExportDialog";
import { ExportResult } from "./ExportResult";
import FileNameToggle from "./FileNameToggle";
import ImageInfoOverlay from "./ImageInfoOverlay";

type CompareMode = "side" | "overlay";
type OperationMode = "sync" | "a" | "b";

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  operationMode: OperationMode;
};

type RotationDragState = {
  pointerId: number;
  startY: number;
  anchorAngle: number;
  mode: DividerDragMode;
};

type CompareSnapshot = {
  globalTransform: TransformState;
  transformAState: ImageTransformState;
  transformBState: ImageTransformState;
  position: number;
  angle: number;
  pivot: { x: number; y: number };
};

type MiddleDragState = {
  pointerId: number;
  anchorX: number;
  anchorY: number;
  axis: "horizontal" | "vertical";
  pivot: { x: number; y: number };
};

type ImageTransformState = {
  imageId: string | null;
  transform: TransformState;
};

type Props = {
  imageA: LocalImage | null;
  imageB: LocalImage | null;
  compareMode: CompareMode;
  onCompareModeChange: (mode: CompareMode) => void;
  comparePosition: number;
  onComparePositionChange: (position: number) => void;
  compareAngle: number;
  comparePivot: { x: number; y: number };
  onCompareAngleChange: (angle: number) => void;
  onCompareRotate: (angle: number) => void;
  onComparePivotChange: (pivot: { x: number; y: number }) => void;
  onCompareRestore: (
    position: number,
    angle: number,
    pivot: { x: number; y: number },
  ) => void;
  onStageSizeChange?: (size: { width: number; height: number }) => void;
  onHelpChange?: (help: string) => void;
  showFileNames: boolean;
  onToggleFileNames: () => void;
  onSwapImages: () => void;
  imagesMetadata: Record<string, ImageMetadata>;
  onImageLoadError?: (imageId: string) => void;
  exportRequestSignal?: number;
};

function ABCompareView({
  imageA,
  imageB,
  compareMode,
  onCompareModeChange,
  comparePosition,
  onComparePositionChange,
  compareAngle,
  comparePivot,
  onCompareRotate,
  onComparePivotChange,
  onCompareRestore,
  onStageSizeChange,
  onHelpChange,
  showFileNames,
  onToggleFileNames,
  onSwapImages,
  imagesMetadata,
  onImageLoadError,
  exportRequestSignal,
}: Props) {
  const { t } = useI18n();

  const rootRef = useRef<HTMLDivElement>(null);
  const overlayStageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const rotationDragRef = useRef<RotationDragState | null>(null);
  const middleDragRef = useRef<MiddleDragState | null>(null);
  const comparePositionRef = useRef(comparePosition);
  const compareAngleRef = useRef(compareAngle);
  const undoStackRef = useRef<CompareSnapshot[]>([]);

  useEffect(() => {
    comparePositionRef.current = comparePosition;
  }, [comparePosition]);

  useEffect(() => {
    compareAngleRef.current = compareAngle;
  }, [compareAngle]);

  useEffect(() => {
    undoStackRef.current = [];
  }, [imageA?.id, imageB?.id]);

  const [operationMode, setOperationMode] = useState<OperationMode>("sync");
  const [isMiddleDragging, setIsMiddleDragging] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const contextMenuRef = useRef<HTMLDivElement | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const handledExportRequestRef = useRef(exportRequestSignal ?? 0);
  const [quickGifConfirmOpen, setQuickGifConfirmOpen] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatus, setExportStatus] = useState("");
  const [savedExportPath, setSavedExportPath] = useState("");
  const [exportSettings, setExportSettings] = useState<ExportSettings>(() => ({
    ...DEFAULT_EXPORT_SETTINGS,
    layout: compareMode,
  }));
  const canOpenExport = Boolean(window.electronAPI);

  useEffect(() => {
    setExportSettings((current) => ({ ...current, layout: compareMode }));
  }, [compareMode]);

  useEffect(() => {
    const signal = exportRequestSignal ?? 0;

    if (signal === handledExportRequestRef.current) {
      return;
    }

    handledExportRequestRef.current = signal;

    if (!imageA || !imageB || exportBusy || exportOpen) {
      return;
    }

    setSavedExportPath("");
    setExportStatus("");
    setExportOpen(true);
  }, [exportBusy, exportOpen, exportRequestSignal, imageA, imageB]);

  useEffect(() => {
    if (!contextMenu) {
      return;
    }

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (contextMenuRef.current?.contains(event.target as Node)) {
        return;
      }

      setContextMenu(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setContextMenu(null);
      }
    };
    const closeMenu = () => setContextMenu(null);

    window.addEventListener("pointerdown", closeOnOutsidePointer, true);
    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("blur", closeMenu);
    window.addEventListener("resize", closeMenu);

    return () => {
      window.removeEventListener("pointerdown", closeOnOutsidePointer, true);
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("blur", closeMenu);
      window.removeEventListener("resize", closeMenu);
    };
  }, [contextMenu]);

  const stageSize = useElementSize(overlayStageRef, compareMode === "overlay");
  const rootSize = useElementSize(rootRef);

  useEffect(() => {
    onStageSizeChange?.({ width: stageSize.width, height: stageSize.height });
  }, [onStageSizeChange, stageSize.height, stageSize.width]);

  /*
   * globalTransform：同步变换。
   * transformA、transformB：A、B 各自的校准变换。
   */
  const [globalTransform, setGlobalTransform] =
    useState<TransformState>(DEFAULT_TRANSFORM);

  const [transformAState, setTransformAState] = useState<ImageTransformState>(() => ({
    imageId: imageA?.id ?? null,
    transform: DEFAULT_TRANSFORM,
  }));

  const [transformBState, setTransformBState] = useState<ImageTransformState>(() => ({
    imageId: imageB?.id ?? null,
    transform: DEFAULT_TRANSFORM,
  }));

  const transformA =
    transformAState.imageId === (imageA?.id ?? null)
      ? transformAState.transform
      : DEFAULT_TRANSFORM;

  const transformB =
    transformBState.imageId === (imageB?.id ?? null)
      ? transformBState.transform
      : DEFAULT_TRANSFORM;

  const setTransformA = useCallback(
    (action: SetStateAction<TransformState>) => {
      const imageId = imageA?.id ?? null;

      setTransformAState((currentState) => {
        const currentTransform =
          currentState.imageId === imageId ? currentState.transform : DEFAULT_TRANSFORM;

        return {
          imageId,
          transform: typeof action === "function" ? action(currentTransform) : action,
        };
      });
    },
    [imageA?.id],
  );

  const setTransformB = useCallback(
    (action: SetStateAction<TransformState>) => {
      const imageId = imageB?.id ?? null;

      setTransformBState((currentState) => {
        const currentTransform =
          currentState.imageId === imageId ? currentState.transform : DEFAULT_TRANSFORM;

        return {
          imageId,
          transform: typeof action === "function" ? action(currentTransform) : action,
        };
      });
    },
    [imageB?.id],
  );

  const applyDragTransform = useCallback(
    (update: { mode: OperationMode; x: number; y: number }) => {
      const nextTransform = (current: TransformState): TransformState => ({
        ...current,
        x: update.x,
        y: update.y,
      });

      if (update.mode === "a") {
        setTransformA(nextTransform);
        return;
      }

      if (update.mode === "b") {
        setTransformB(nextTransform);
        return;
      }

      setGlobalTransform(nextTransform);
    },
    [setTransformA, setTransformB],
  );

  const { schedule: scheduleDragTransform, flush: flushDragTransform } =
    useFrameScheduler(applyDragTransform);
  const { schedule: scheduleComparePosition, flush: flushComparePosition } =
    useFrameScheduler(onComparePositionChange);
  const { schedule: scheduleComparePivot, flush: flushComparePivot } =
    useFrameScheduler(onComparePivotChange);
  const { schedule: scheduleCompareAngle, flush: flushCompareAngle } = useFrameScheduler(
    (nextAngle: number) => {
      onCompareRotate(nextAngle);
    },
  );

  const [isPanning, setIsPanning] = useState(false);
  useEffect(() => {
    const operationDescription =
      operationMode === "sync"
        ? t("syncBothImages")
        : operationMode === "a"
          ? t("adjustOnlyA")
          : t("adjustOnlyB");

    const help = [
      `${t("current")}: ${operationDescription}`,
      t("wheelZoom"),
      t("dragToPan"),
      t("rotateDividerHint"),
      t("compareContextHint"),
      t("switchBackToSync"),
      t("compareKeyboardHelp"),
    ].join(" | ");

    onHelpChange?.(help);
  }, [operationMode, onHelpChange, t]);

  function getOperationTransform() {
    if (operationMode === "a") {
      return transformA;
    }

    if (operationMode === "b") {
      return transformB;
    }

    return globalTransform;
  }

  const updateOperationTransform = useCallback(
    (updater: (current: TransformState) => TransformState) => {
      if (operationMode === "a") {
        setTransformA(updater);
        return;
      }

      if (operationMode === "b") {
        setTransformB(updater);
        return;
      }

      setGlobalTransform(updater);
    },
    [operationMode, setTransformA, setTransformB],
  );

  /*
   * 当前图片的最终显示状态：
   *
   * 最终缩放 = 同步缩放 × 单图校准缩放
   * 最终位置 = 同步位置 + 单图校准位置 × 同步缩放
   */
  function getFinalTransform(localTransform: TransformState) {
    return composeTransforms(globalTransform, localTransform);
  }

  const finalTransformA = getFinalTransform(transformA);

  const finalTransformB = getFinalTransform(transformB);

  /*
   * 非被动滚轮监听器。
   * 根据“同步 / 调整 A / 调整 B”决定缩放哪一层。
   */
  useEffect(() => {
    const root = rootRef.current;

    if (!root) {
      return;
    }

    function handleWheel(event: globalThis.WheelEvent) {
      const target = event.target;

      if (!(target instanceof Element)) {
        return;
      }

      const viewport = target.closest<HTMLElement>(".ab-independent-viewport");

      if (!viewport || !root?.contains(viewport)) {
        return;
      }

      event.preventDefault();

      const zoomStep = event.deltaY < 0 ? 10 : -10;

      const viewportRect = viewport.getBoundingClientRect();

      const pointerX = event.clientX - (viewportRect.left + viewportRect.width / 2);

      const pointerY = event.clientY - (viewportRect.top + viewportRect.height / 2);

      updateOperationTransform((current) => {
        const nextZoom = clampZoom(current.zoom + zoomStep);

        if (nextZoom === current.zoom) {
          return current;
        }

        return zoomAtPoint(current, nextZoom, pointerX, pointerY);
      });
    }

    root.addEventListener("wheel", handleWheel, {
      passive: false,
    });

    return () => {
      root.removeEventListener("wheel", handleWheel);
    };
  }, [updateOperationTransform]);

  function changeCurrentZoom(step: number) {
    updateOperationTransform((current) => ({
      ...current,
      zoom: clampZoom(current.zoom + step),
    }));
  }

  function pushCompareUndo() {
    undoStackRef.current.push({
      globalTransform: { ...globalTransform },
      transformAState: {
        imageId: transformAState.imageId,
        transform: { ...transformAState.transform },
      },
      transformBState: {
        imageId: transformBState.imageId,
        transform: { ...transformBState.transform },
      },
      position: comparePosition,
      angle: compareAngle,
      pivot: comparePivot,
    });

    if (undoStackRef.current.length > 30) {
      undoStackRef.current.shift();
    }
  }

  function undoCompareReset() {
    const snapshot = undoStackRef.current.pop();

    if (!snapshot) {
      return;
    }

    setGlobalTransform(snapshot.globalTransform);
    setTransformAState(snapshot.transformAState);
    setTransformBState(snapshot.transformBState);
    onCompareRestore(snapshot.position, snapshot.angle, snapshot.pivot);
    setIsPanning(false);
  }

  function resetCurrentTransform() {
    pushCompareUndo();

    if (operationMode === "a") {
      setTransformA(DEFAULT_TRANSFORM);
      return;
    }

    if (operationMode === "b") {
      setTransformB(DEFAULT_TRANSFORM);
      return;
    }

    setGlobalTransform(DEFAULT_TRANSFORM);
  }

  function fitCurrentTransform() {
    pushCompareUndo();
    updateOperationTransform((current) => ({
      ...current,
      zoom: 100,
      x: 0,
      y: 0,
    }));
  }

  function resetSyncTransforms() {
    pushCompareUndo();
    setGlobalTransform(DEFAULT_TRANSFORM);
    setTransformA(DEFAULT_TRANSFORM);
    setTransformB(DEFAULT_TRANSFORM);
    setOperationMode("sync");
    setIsPanning(false);

    dragRef.current = null;
    rotationDragRef.current = null;
    middleDragRef.current = null;
    setIsMiddleDragging(false);
  }

  function resetCompareSlider() {
    pushCompareUndo();
    onCompareRestore(50, 0, { x: 0.5, y: 0.5 });
    setIsPanning(false);

    dragRef.current = null;
    rotationDragRef.current = null;
    middleDragRef.current = null;
    setIsMiddleDragging(false);
  }

  function resetAllTransforms() {
    pushCompareUndo();
    setGlobalTransform(DEFAULT_TRANSFORM);
    setTransformA(DEFAULT_TRANSFORM);
    setTransformB(DEFAULT_TRANSFORM);
    onCompareRestore(50, 0, { x: 0.5, y: 0.5 });
    setIsPanning(false);

    dragRef.current = null;
    rotationDragRef.current = null;
    middleDragRef.current = null;
    setIsMiddleDragging(false);
  }

  function rotateCurrentTransform(degrees = 90) {
    updateOperationTransform((current) => ({
      ...current,
      rotation: (current.rotation + degrees + 360) % 360,
    }));
  }

  function toggleFlip(axis: "x" | "y") {
    updateOperationTransform((current) => ({
      ...current,
      ...(axis === "x" ? { flipX: !current.flipX } : { flipY: !current.flipY }),
    }));
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (isTextEditingTarget(event.target)) {
        return;
      }

      const modified = event.ctrlKey || event.metaKey;

      if (modified && event.key.toLowerCase() === "e" && !exportOpen) {
        event.preventDefault();

        if (exportBusy) {
          return;
        }

        setSavedExportPath("");
        setExportStatus("");

        if (event.shiftKey) {
          setQuickGifConfirmOpen(true);
        } else {
          setExportOpen(true);
        }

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

        updateOperationTransform((current) => ({
          ...current,
          zoom: clampZoom(current.zoom + step),
        }));
        return;
      }

      if (action === "undo") {
        undoCompareReset();
        return;
      }

      if (action === "flip-horizontal") {
        toggleFlip("x");
        return;
      }

      if (action === "flip-vertical") {
        toggleFlip("y");
        return;
      }

      if (action === "rotate-clockwise" || action === "rotate-counter-clockwise") {
        const degrees = getRotationDegrees(event);
        const step = action === "rotate-clockwise" ? degrees : -degrees;

        updateOperationTransform((current) => ({
          ...current,
          rotation: (current.rotation + step + 360) % 360,
        }));
        return;
      }

      if (action === "fit-view") {
        fitCurrentTransform();
        return;
      }

      if (action === "reset-all") {
        resetAllTransforms();
        return;
      }

      if (action === "reset-view") {
        resetCurrentTransform();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    exportBusy,
    exportOpen,
    exportSettings,
    imageA,
    imageB,
    onComparePositionChange,
    onCompareRestore,
    onCompareRotate,
    fitCurrentTransform,
    resetAllTransforms,
    resetCurrentTransform,
    rootSize.height,
    rootSize.width,
    setTransformA,
    setTransformB,
    undoCompareReset,
    updateOperationTransform,
  ]);

  useEffect(() => {
    if (!contextMenu) {
      return;
    }

    const closeMenu = () => setContextMenu(null);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    };

    window.addEventListener("pointerdown", closeMenu);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("pointerdown", closeMenu);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [contextMenu]);

  useEffect(() => {
    if (!exportStatus || exportBusy || exportOpen || savedExportPath) {
      return;
    }

    const timer = window.setTimeout(() => setExportStatus(""), 4000);

    return () => window.clearTimeout(timer);
  }, [exportBusy, exportOpen, exportStatus, savedExportPath]);

  function exportOptions(
    layout: ExportLayout,
    background: ExportBackground,
    showNames: boolean,
    showBadges: boolean,
    namePosition: ExportNamePosition,
  ) {
    return {
      layout,
      background,
      showNames,
      showBadges,
      namePosition,
      dividerWidth: exportSettings.dividerWidth,
      width: rootSize.width,
      height: rootSize.height,
      position: comparePositionRef.current,
      angle: compareAngleRef.current,
      pivot: comparePivot,
      transformA: composeTransforms(globalTransform, transformA),
      transformB: composeTransforms(globalTransform, transformB),
    };
  }

  async function exportImage(
    layout: ExportLayout,
    background: ExportBackground,
    showNames: boolean,
    showBadges: boolean,
    namePosition: ExportNamePosition,
    fileName = "",
  ) {
    if (!imageA || !imageB || rootSize.width <= 0 || rootSize.height <= 0) {
      return;
    }

    const defaultName = getExportFileName(
      { nameA: imageA.name, nameB: imageB.name },
      layout,
      "png",
      fileName,
    );
    let targetPath: string | null | undefined;

    try {
      targetPath = await chooseExportPath(defaultName, "png");
    } catch (error) {
      setExportStatus(`${t("exportFailed")}: ${describeExportError(error)}`);
      return;
    }

    if (targetPath === null) {
      setSavedExportPath("");
      setExportStatus("");
      return;
    }

    setExportBusy(true);
    setExportProgress(0.1);
    setSavedExportPath("");
    setExportStatus(t("exporting"));

    try {
      const images = await loadComparisonImages(imageA, imageB);
      setExportProgress(0.4);
      const canvas = createComparisonCanvas(
        images,
        exportOptions(layout, background, showNames, showBadges, namePosition),
      );
      const blob = await canvasToPngBlob(canvas);
      setExportProgress(0.9);
      const savedPath = targetPath
        ? await writeExportBlobToPath(targetPath, blob)
        : await saveExportBlob(blob, defaultName, "png");

      if (savedPath) {
        setSavedExportPath(savedPath);
        setExportStatus(t("exportSaved"));
      } else {
        setExportStatus("");
      }
    } catch (error) {
      setExportStatus(`${t("exportFailed")}: ${describeExportError(error)}`);
    } finally {
      setExportBusy(false);
      setExportProgress(0);
    }
  }

  async function exportVideo(
    background: ExportBackground,
    showNames: boolean,
    showBadges: boolean,
    namePosition: ExportNamePosition,
    format: AnimationFormat,
    durationSeconds: number,
    fileName = "",
  ) {
    if (!imageA || !imageB || rootSize.width <= 0 || rootSize.height <= 0) {
      return;
    }

    const defaultName = getExportFileName(
      { nameA: imageA.name, nameB: imageB.name },
      "overlay",
      format,
      fileName,
    );
    let targetPath: string | null | undefined;

    try {
      targetPath = await chooseExportPath(defaultName, format);
    } catch (error) {
      setExportStatus(`${t("exportFailed")}: ${describeExportError(error)}`);
      return;
    }

    if (targetPath === null) {
      setSavedExportPath("");
      setExportStatus("");
      return;
    }

    setExportBusy(true);
    setExportProgress(0);
    setSavedExportPath("");
    setExportStatus(t("exporting"));

    try {
      const images = await loadComparisonImages(imageA, imageB);
      const blob =
        format === "gif"
          ? await createComparisonGif(
              images,
              exportOptions("overlay", background, showNames, showBadges, namePosition),
              {
                durationSeconds,
                axis: exportSettings.animationAxis,
                onProgress: setExportProgress,
              },
            )
          : await createComparisonVideo(
              images,
              exportOptions("overlay", background, showNames, showBadges, namePosition),
              {
                durationSeconds,
                fps: 30,
                format,
                axis: exportSettings.animationAxis,
                onProgress: setExportProgress,
              },
            );
      setExportProgress(0.98);
      const savedPath = targetPath
        ? await writeExportBlobToPath(targetPath, blob)
        : await saveExportBlob(blob, defaultName, format);

      if (savedPath) {
        setSavedExportPath(savedPath);
        setExportStatus(t("exportSaved"));
      } else {
        setExportStatus("");
      }
    } catch (error) {
      setExportStatus(`${t("exportFailed")}: ${describeExportError(error)}`);
    } finally {
      setExportBusy(false);
      setExportProgress(0);
    }
  }

  function describeExportError(error: unknown) {
    const message = error instanceof Error ? error.message : String(error);

    return message.includes("Video recording produced no data")
      ? t("exportVideoUnavailable")
      : message;
  }

  async function openSavedExport() {
    if (!savedExportPath) {
      return;
    }

    const opened = await openLocalPath(savedExportPath);

    if (!opened) {
      setExportStatus(`${t("exportFailed")}: ${savedExportPath}`);
    }
  }

  async function revealSavedExport() {
    if (!savedExportPath) {
      return;
    }

    const revealed = await showLocalPathInFolder(savedExportPath);

    if (!revealed) {
      setExportStatus(`${t("exportFailed")}: ${savedExportPath}`);
    }
  }

  function handleContextMenu(event: React.MouseEvent<HTMLDivElement>) {
    event.preventDefault();
    setContextMenu({ x: event.clientX, y: event.clientY });
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button === 1) {
      if (compareMode !== "overlay") {
        return;
      }

      const container = overlayStageRef.current;

      if (!container) {
        return;
      }

      const rect = container.getBoundingClientRect();

      if (rect.width === 0) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const axis = event.shiftKey ? "vertical" : "horizontal";
      const pivot = {
        x:
          axis === "horizontal"
            ? Math.min(rect.width, Math.max(0, event.clientX - rect.left))
            : comparePivot.x * rect.width,
        y:
          axis === "vertical"
            ? Math.min(rect.height, Math.max(0, event.clientY - rect.top))
            : comparePivot.y * rect.height,
      };

      onComparePivotChange({
        x: pivot.x / rect.width,
        y: pivot.y / rect.height,
      });
      middleDragRef.current = {
        pointerId: event.pointerId,
        anchorX: event.clientX,
        anchorY: event.clientY,
        axis,
        pivot,
      };
      setIsMiddleDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }

    if (event.button !== 0) {
      return;
    }

    if (compareMode === "overlay" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      event.stopPropagation();

      rotationDragRef.current = {
        pointerId: event.pointerId,
        startY: event.clientY,
        anchorAngle: compareAngleRef.current,
        mode: getDividerDragMode(event),
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }

    const current = getOperationTransform();

    event.preventDefault();
    event.stopPropagation();

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: current.x,
      originY: current.y,
      operationMode,
    };

    setIsPanning(true);

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const middleDrag = middleDragRef.current;

    if (middleDrag?.pointerId === event.pointerId) {
      event.preventDefault();
      event.stopPropagation();

      const container = overlayStageRef.current;
      const rect = container?.getBoundingClientRect();

      if (!rect || rect.width === 0) {
        return;
      }

      const nextAxis = event.shiftKey ? "vertical" : "horizontal";

      if (nextAxis !== middleDrag.axis) {
        middleDrag.axis = nextAxis;
        middleDrag.anchorX = event.clientX;
        middleDrag.anchorY = event.clientY;
        middleDrag.pivot = {
          x: comparePivot.x * rect.width,
          y: comparePivot.y * rect.height,
        };
      }

      const nextPivot = {
        x:
          middleDrag.axis === "horizontal"
            ? Math.min(
                rect.width,
                Math.max(0, middleDrag.pivot.x + event.clientX - middleDrag.anchorX),
              )
            : comparePivot.x * rect.width,
        y:
          middleDrag.axis === "vertical"
            ? Math.min(
                rect.height,
                Math.max(0, middleDrag.pivot.y + event.clientY - middleDrag.anchorY),
              )
            : comparePivot.y * rect.height,
      };

      middleDrag.pivot = nextPivot;
      middleDrag.anchorX = event.clientX;
      middleDrag.anchorY = event.clientY;
      scheduleComparePivot({
        x: nextPivot.x / rect.width,
        y: nextPivot.y / rect.height,
      });
      return;
    }

    const rotationDrag = rotationDragRef.current;

    if (rotationDrag?.pointerId === event.pointerId) {
      event.preventDefault();
      event.stopPropagation();

      const nextMode = getDividerDragMode(event);

      if (nextMode !== rotationDrag.mode) {
        rotationDrag.mode = nextMode;
        rotationDrag.startY = event.clientY;
        rotationDrag.anchorAngle = compareAngleRef.current;
      }

      const delta = (rotationDrag.startY - event.clientY) * 0.25;
      const next = applyDividerRotationDrag({
        mode: rotationDrag.mode,
        anchorAngle: rotationDrag.anchorAngle,
        delta,
        min: -90,
        max: 90,
      });

      compareAngleRef.current = next;
      scheduleCompareAngle(next);
      return;
    }

    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const moveX = event.clientX - drag.startX;

    const moveY = event.clientY - drag.startY;

    scheduleDragTransform({
      mode: drag.operationMode,
      x: drag.originX + moveX,
      y: drag.originY + moveY,
    });
  }

  function stopPointerDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (middleDragRef.current?.pointerId === event.pointerId) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      flushComparePivot();
      middleDragRef.current = null;
      setIsMiddleDragging(false);
      return;
    }

    if (rotationDragRef.current?.pointerId === event.pointerId) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      flushCompareAngle();
      rotationDragRef.current = null;
      setIsPanning(false);
      return;
    }

    if (dragRef.current?.pointerId !== event.pointerId) {
      return;
    }

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    flushDragTransform();
    dragRef.current = null;
    setIsPanning(false);
  }

  if (!imageA || !imageB) {
    return (
      <div className="compare-warning">
        <Columns2 size={46} />

        <h2>{t("needTwoImages")}</h2>

        <p>{t("needTwoImagesDescription")}</p>
      </div>
    );
  }

  const operationTransform = getOperationTransform();
  const operationZoom = operationTransform.zoom;
  const operationRotation = operationTransform.rotation;

  const transformStyleA = {
    transform: `translate(${finalTransformA.x}px, ${finalTransformA.y}px) scale(${finalTransformA.zoom}) rotate(${finalTransformA.rotation}deg) scaleX(${finalTransformA.flipX ? -1 : 1}) scaleY(${finalTransformA.flipY ? -1 : 1})`,
  };

  const transformStyleB = {
    transform: `translate(${finalTransformB.x}px, ${finalTransformB.y}px) scale(${finalTransformB.zoom}) rotate(${finalTransformB.rotation}deg) scaleX(${finalTransformB.flipX ? -1 : 1}) scaleY(${finalTransformB.flipY ? -1 : 1})`,
  };
  const toolbarCenterTarget =
    typeof document !== "undefined"
      ? document.getElementById("viewer-toolbar-center")
      : null;

  const toolbarActionsTarget =
    typeof document !== "undefined"
      ? document.getElementById("viewer-toolbar-actions")
      : null;
  const dividerTopX = getDividerTopIntersectionX(
    stageSize.width,
    stageSize.height,
    compareAngle,
    { x: comparePivot.x * stageSize.width, y: comparePivot.y * stageSize.height },
  );
  const readoutX = clamp(dividerTopX, 28, Math.max(28, stageSize.width - 28));

  return (
    <>
      {/* 顶部中间：对比方式和操作对象 */}
      {toolbarCenterTarget &&
        createPortal(
          <div className="ab-toolbar-portal ab-toolbar-portal-center">
            <div
              className="ab-display-modes"
              role="group"
              aria-label={t("compareDisplayMode")}
            >
              <button
                type="button"
                title={`${t("sideBySide")} · V`}
                className={compareMode === "side" ? "active" : ""}
                aria-pressed={compareMode === "side"}
                onClick={() => onCompareModeChange("side")}
              >
                <Columns2 size={16} />
                {t("sideBySide")}
              </button>
              <button
                type="button"
                title={`${t("overlayCompare")} · V`}
                className={compareMode === "overlay" ? "active" : ""}
                aria-pressed={compareMode === "overlay"}
                onClick={() => onCompareModeChange("overlay")}
              >
                <Layers3 size={15} />
                {t("overlayCompare")}
              </button>
            </div>
            <div className="ab-toolbar-separator" />
            <div
              className="ab-operation-modes"
              role="group"
              aria-label={t("operationTarget")}
            >
              <span>{t("operationTarget")}:</span>
              <button
                type="button"
                className={operationMode === "sync" ? "active sync" : ""}
                aria-pressed={operationMode === "sync"}
                onClick={() => setOperationMode("sync")}
              >
                {t("sync")}
              </button>
              <button
                type="button"
                className={operationMode === "a" ? "active image-a" : ""}
                aria-pressed={operationMode === "a"}
                onClick={() => setOperationMode("a")}
              >
                {t("adjustA")}
              </button>
              <button
                type="button"
                className={operationMode === "b" ? "active image-b" : ""}
                aria-pressed={operationMode === "b"}
                onClick={() => setOperationMode("b")}
              >
                {t("adjustB")}
              </button>
            </div>
          </div>,
          toolbarCenterTarget,
        )}
      {/* 顶部右侧：缩放和复位 */}
      {toolbarActionsTarget &&
        createPortal(
          <div className="ab-toolbar-portal ab-transform-controls">
            <div className="ab-zoom-cluster">
              <button
                type="button"
                title={`${t("zoomOutCurrent")} · -`}
                aria-label={t("zoomOutCurrent")}
                onClick={() => changeCurrentZoom(-10)}
              >
                <Minus size={15} />
              </button>
              <button
                type="button"
                className="ab-zoom-value"
                title={`${t("resetCurrentTitle")} · 0 (${operationZoom}% · ${operationRotation}°)`}
                aria-label={`${t("currentZoom")}: ${operationZoom}%, ${t("rotationAngle")}: ${operationRotation}°`}
                aria-live="polite"
                aria-atomic="true"
                onClick={resetCurrentTransform}
              >
                {operationZoom}% · {operationRotation}°
              </button>
              <button
                type="button"
                title={`${t("zoomInCurrent")} · +`}
                aria-label={t("zoomInCurrent")}
                onClick={() => changeCurrentZoom(10)}
              >
                <Plus size={15} />
              </button>
            </div>
            <FileNameToggle showFileNames={showFileNames} onToggle={onToggleFileNames} />
            <button
              type="button"
              className="transform-action-button transform-fit-button"
              title={`${t("fitToWindow")} · F`}
              aria-label={t("fitToWindow")}
              onClick={fitCurrentTransform}
            >
              <Maximize size={15} />
              <span>{t("fitToWindow")}</span>
            </button>
            <button
              type="button"
              className="transform-action-button transform-reset-button"
              title={`${t("resetTransformTitle")} · 0`}
              aria-label={t("resetTransformTitle")}
              onClick={resetCurrentTransform}
            >
              <RefreshCcw size={15} />
              <span>{t("resetTransformShort")}</span>
            </button>
            <button
              type="button"
              className="transform-action-button transform-reset-sync-button"
              title={t("resetSyncTitle")}
              aria-label={t("resetSyncTitle")}
              onClick={resetSyncTransforms}
            >
              <RefreshCcwDot size={15} />
              <span>{t("resetSync")}</span>
            </button>
            <button
              type="button"
              className="transform-action-button transform-reset-slider-button"
              title={t("resetSliderTitle")}
              aria-label={t("resetSliderTitle")}
              onClick={resetCompareSlider}
            >
              <SeparatorHorizontal size={15} />
              <span>{t("resetSlider")}</span>
            </button>
            <button
              type="button"
              className={`transform-action-button transform-mirror-button${operationTransform.flipX ? " is-active" : ""}`}
              title={`${t("mirrorHorizontal")} · D`}
              aria-label={t("mirrorHorizontal")}
              aria-pressed={operationTransform.flipX}
              onClick={() => toggleFlip("x")}
            >
              <FlipHorizontal size={15} />
              <span>{t("mirrorHorizontalShort")}</span>
            </button>
            <button
              type="button"
              className={`transform-action-button transform-mirror-button${operationTransform.flipY ? " is-active" : ""}`}
              title={`${t("mirrorVertical")} · Ctrl+D`}
              aria-label={t("mirrorVertical")}
              aria-pressed={operationTransform.flipY}
              onClick={() => toggleFlip("y")}
            >
              <FlipVertical size={15} />
              <span>{t("mirrorVerticalShort")}</span>
            </button>
            <button
              type="button"
              className="transform-action-button transform-rotate-button"
              title={`${t("rotateCounterClockwise")} 90° · Alt+R`}
              aria-label={`${t("rotateCounterClockwise")} 90°`}
              onClick={() => rotateCurrentTransform(-90)}
            >
              <RotateCcw size={15} />
              <span>-90°</span>
            </button>
            <button
              type="button"
              className="transform-action-button transform-rotate-button"
              title={`${t("rotateCurrentTarget")} · R / Shift+R 45° / Ctrl+R 180°`}
              aria-label={t("rotateCurrentTarget")}
              onClick={() => rotateCurrentTransform(90)}
            >
              <RotateCw size={15} />
              <span>{t("rotate90")}</span>
            </button>
            <button
              type="button"
              className="transform-action-button transform-reset-button"
              title={`${t("resetAllTitle")} · Ctrl+M`}
              aria-label={t("resetAllTitle")}
              onClick={resetAllTransforms}
            >
              <RefreshCw size={15} />
              <span>{t("resetAll")}</span>
            </button>
          </div>,
          toolbarActionsTarget,
        )}
      {/* 原来的 A/B 根节点继续保留 */}
      <div
        ref={rootRef}
        className={["ab-independent-view", isPanning ? "is-ab-panning" : ""]
          .filter(Boolean)
          .join(" ")}
        onWheel={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        onContextMenu={handleContextMenu}
      >
        {compareMode === "side" ? (
          <div className="ab-side-view">
            <div className="ab-side-panel">
              <div className="compare-label">A</div>

              <div
                className="ab-independent-viewport"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={stopPointerDrag}
                onPointerCancel={stopPointerDrag}
              >
                <img
                  src={imageA.url}
                  alt={imageA.name}
                  decoding="async"
                  draggable={false}
                  onError={() => onImageLoadError?.(imageA.id)}
                  style={transformStyleA}
                />
                {showFileNames && (
                  <ImageInfoOverlay image={imageA} metadata={imagesMetadata[imageA.id]} />
                )}
              </div>
            </div>

            <div className="compare-divider" />

            <div className="ab-side-panel">
              <div className="compare-label ab-label-b">B</div>

              <div
                className="ab-independent-viewport"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={stopPointerDrag}
                onPointerCancel={stopPointerDrag}
              >
                <img
                  src={imageB.url}
                  alt={imageB.name}
                  decoding="async"
                  draggable={false}
                  onError={() => onImageLoadError?.(imageB.id)}
                  style={transformStyleB}
                />
                {showFileNames && (
                  <ImageInfoOverlay image={imageB} metadata={imagesMetadata[imageB.id]} />
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="ab-overlay-view">
            <div
              ref={overlayStageRef}
              className={[
                "ab-overlay-stage",
                "ab-independent-viewport",
                isMiddleDragging ? "is-middle-dragging" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={stopPointerDrag}
              onPointerCancel={stopPointerDrag}
              style={
                isMiddleDragging
                  ? { cursor: getDividerDragCursor(compareAngle) }
                  : undefined
              }
            >
              <img
                className="ab-overlay-image"
                src={imageA.url}
                alt={imageA.name}
                decoding="async"
                draggable={false}
                onError={() => onImageLoadError?.(imageA.id)}
                style={transformStyleA}
              />

              <div
                className="ab-overlay-b-layer"
                style={{
                  clipPath: getOverlayClipPath(
                    stageSize.width,
                    stageSize.height,
                    comparePosition,
                    compareAngle,
                    {
                      x: comparePivot.x * stageSize.width,
                      y: comparePivot.y * stageSize.height,
                    },
                  ),
                }}
              >
                <img
                  className="ab-overlay-image"
                  src={imageB.url}
                  alt={imageB.name}
                  decoding="async"
                  draggable={false}
                  onError={() => onImageLoadError?.(imageB.id)}
                  style={transformStyleB}
                />
              </div>

              <SplitDivider
                containerRef={overlayStageRef}
                containerSize={stageSize}
                value={comparePosition}
                onChange={scheduleComparePosition}
                onChangeEnd={flushComparePosition}
                angle={compareAngle}
                pivot={{
                  x: comparePivot.x * stageSize.width,
                  y: comparePivot.y * stageSize.height,
                }}
                onAngleChange={scheduleCompareAngle}
                onAngleChangeEnd={flushCompareAngle}
                onPivotChange={(nextPivot) => {
                  if (stageSize.width <= 0 || stageSize.height <= 0) {
                    return;
                  }

                  scheduleComparePivot({
                    x: nextPivot.x / stageSize.width,
                    y: nextPivot.y / stageSize.height,
                  });
                }}
                onPivotChangeEnd={flushComparePivot}
                label={t("compareDivider")}
                rotateLabel={t("rotateDivider")}
              />

              <div
                className="split-divider-readout"
                aria-hidden="true"
                data-testid="divider-readout"
                style={{ left: `${readoutX}px` }}
              >
                {comparePosition.toFixed(1)}%
              </div>

              <div
                className={[
                  "overlay-label",
                  "overlay-label-a",
                  compareAngle < -45 ? "is-bottom" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                A
              </div>

              <div
                className={[
                  "overlay-label",
                  "overlay-label-b",
                  compareAngle > 45 ? "is-bottom" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                B
              </div>

              {showFileNames && (
                <>
                  <ImageInfoOverlay
                    image={imageA}
                    metadata={imagesMetadata[imageA.id]}
                    prefix="A"
                    className="ab-overlay-name is-a"
                  />
                  <ImageInfoOverlay
                    image={imageB}
                    metadata={imagesMetadata[imageB.id]}
                    prefix="B"
                    className="ab-overlay-name is-b"
                  />
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {contextMenu
        ? createPortal(
            <div
              ref={contextMenuRef}
              role="menu"
              aria-label={t("compare")}
              className="fixed z-50 min-w-52 rounded-control border border-app-border bg-app-surface-raised p-1 shadow-popover"
              style={{
                left: Math.max(8, Math.min(contextMenu.x, window.innerWidth - 220)),
                top: Math.max(8, Math.min(contextMenu.y, window.innerHeight - 240)),
              }}
              onPointerDown={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-left text-body text-app-text hover:bg-app-surface-hover"
                onClick={() => {
                  setContextMenu(null);
                  onSwapImages();
                }}
              >
                <ArrowLeftRight size={14} aria-hidden="true" />
                {t("exportSwap")}
              </button>
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-left text-body text-app-text hover:bg-app-surface-hover"
                onClick={() => {
                  setContextMenu(null);
                  resetCompareSlider();
                }}
              >
                <SeparatorHorizontal size={14} aria-hidden="true" />
                {t("resetSlider")}
              </button>
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-left text-body text-app-text hover:bg-app-surface-hover"
                onClick={() => {
                  setContextMenu(null);
                  void exportImage(
                    compareMode,
                    "black",
                    true,
                    true,
                    "bottom",
                    exportSettings.fileName,
                  );
                }}
              >
                <Download size={14} aria-hidden="true" />
                {t("exportCurrent")}
              </button>
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-left text-body text-app-text hover:bg-app-surface-hover"
                onClick={() => {
                  setContextMenu(null);
                  setExportStatus("");
                  setSavedExportPath("");
                  setExportOpen(true);
                }}
              >
                <Film size={14} aria-hidden="true" />
                {t("exportImageMenu")} · Ctrl+E
              </button>
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-left text-body text-app-text hover:bg-app-surface-hover"
                onClick={() => {
                  setContextMenu(null);
                  setQuickGifConfirmOpen(true);
                }}
              >
                <Film size={14} aria-hidden="true" />
                {t("quickExportGif")} · Ctrl+Shift+E
              </button>
            </div>,
            document.body,
          )
        : null}

      <Dialog
        open={quickGifConfirmOpen}
        onClose={() => setQuickGifConfirmOpen(false)}
        title={t("quickGifConfirmTitle")}
        description={t("quickGifConfirmDescription")}
        closeLabel={t("close")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setQuickGifConfirmOpen(false)}>
              {t("cancel")}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setQuickGifConfirmOpen(false);
                void exportVideo(
                  exportSettings.background,
                  exportSettings.showNames,
                  exportSettings.showBadges,
                  exportSettings.namePosition,
                  "gif",
                  exportSettings.durationSeconds,
                  exportSettings.fileName,
                );
              }}
            >
              {t("quickGifConfirmAction")}
            </Button>
          </>
        }
      >
        <p className="text-body text-app-muted">
          {t("exportVideoDuration")}: {exportSettings.durationSeconds}s ·{" "}
          {t("exportDividerWidth")}: {exportSettings.dividerWidth}px ·{" "}
          {t("exportAnimationAxis")}:{" "}
          {exportSettings.animationAxis === "vertical"
            ? t("exportAxisVertical")
            : t("exportAxisHorizontal")}
        </p>
      </Dialog>

      <ExportDialog
        open={exportOpen}
        settings={exportSettings}
        onSettingsChange={setExportSettings}
        onClose={() => {
          if (!exportBusy) {
            setExportOpen(false);
          }
        }}
        onExportImage={({
          layout,
          background,
          showNames,
          showBadges,
          namePosition,
          fileName,
        }) =>
          void exportImage(
            layout,
            background,
            showNames,
            showBadges,
            namePosition,
            fileName,
          )
        }
        onExportVideo={({
          background,
          showNames,
          showBadges,
          namePosition,
          format,
          durationSeconds,
          fileName,
        }) =>
          void exportVideo(
            background,
            showNames,
            showBadges,
            namePosition,
            format,
            durationSeconds,
            fileName,
          )
        }
        busy={exportBusy}
        status={exportStatus}
        progress={exportProgress}
        savedPath={savedExportPath}
        canOpenExport={canOpenExport}
        onOpenSaved={() => void openSavedExport()}
        onRevealSaved={() => void revealSavedExport()}
      />

      {exportBusy && !exportOpen ? (
        <div
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-control border border-app-border bg-app-surface-raised px-3 py-2 text-caption text-app-text shadow-popover"
          role="status"
        >
          {t("exporting")} {Math.round(exportProgress * 100)}%
        </div>
      ) : null}

      {!exportBusy && !exportOpen && (savedExportPath || exportStatus) ? (
        <div className="export-result-toast fixed bottom-24 left-1/2 z-50 -translate-x-1/2">
          {savedExportPath ? (
            <ExportResult
              path={savedExportPath}
              canOpen={canOpenExport}
              onOpen={() => void openSavedExport()}
              onReveal={() => void revealSavedExport()}
              onDismiss={() => {
                setSavedExportPath("");
                setExportStatus("");
              }}
              compact
              autoCloseMs={3000}
              onAutoClose={() => {
                setSavedExportPath("");
                setExportStatus("");
              }}
            />
          ) : (
            <div className="rounded-control border border-app-border bg-app-surface-raised px-3 py-2 text-center text-caption text-app-text shadow-popover">
              {exportStatus}
            </div>
          )}
        </div>
      ) : null}
    </>
  );
}

export default memo(ABCompareView, (previous, next) => {
  return (
    hasSameDisplayImage(previous.imageA, next.imageA) &&
    hasSameDisplayImage(previous.imageB, next.imageB) &&
    previous.comparePosition === next.comparePosition &&
    previous.onComparePositionChange === next.onComparePositionChange &&
    previous.compareAngle === next.compareAngle &&
    previous.comparePivot === next.comparePivot &&
    previous.onCompareAngleChange === next.onCompareAngleChange &&
    previous.onCompareRotate === next.onCompareRotate &&
    previous.onComparePivotChange === next.onComparePivotChange &&
    previous.onCompareRestore === next.onCompareRestore &&
    previous.compareMode === next.compareMode &&
    previous.onCompareModeChange === next.onCompareModeChange &&
    previous.onHelpChange === next.onHelpChange &&
    previous.showFileNames === next.showFileNames &&
    previous.onToggleFileNames === next.onToggleFileNames &&
    previous.onSwapImages === next.onSwapImages &&
    previous.onImageLoadError === next.onImageLoadError &&
    previous.exportRequestSignal === next.exportRequestSignal
  );
});
