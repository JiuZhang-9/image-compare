import { useCallback, useEffect, useRef, useState } from "react";
import type {
  DragEvent,
  MouseEvent as ReactMouseEvent,
  WheelEvent as ReactWheelEvent,
} from "react";
import { Minimize2, X } from "lucide-react";
import EmptyState from "@/components/EmptyState";
import { CanvasRuler } from "@/components/CanvasRuler";
import ImageSidebar from "@/components/ImageSidebar";
import ImportNotice from "@/components/ImportNotice";
import SingleImageView from "@/components/SingleImageView";
import ViewerToolbar from "@/components/ViewerToolbar";
import MultiCompareView from "@/components/MultiCompareView";
import ABCompareView from "@/components/ABCompareView";
import AboutModal from "@/components/AboutModal";
import { SettingsDialog } from "@/components/SettingsDialog";
import { Filmstrip } from "@/components/workbench/Filmstrip";
import { Inspector } from "@/components/workbench/Inspector";
import { WorkbenchStatusBar } from "@/components/workbench/WorkbenchStatusBar";
import { WorkbenchTopBar } from "@/components/workbench/WorkbenchTopBar";
import { useAppPreferences } from "@/hooks/useAppPreferences";
import { useAutoUpdater } from "@/hooks/useAutoUpdater";
import { useFrameScheduler } from "@/hooks/useFrameScheduler";
import { useImageLibrary } from "@/hooks/useImageLibrary";
import { useImageMetadata } from "@/hooks/useImageMetadata";
import { useI18n } from "./useI18n";
import "./App.css";
import { IconButton, Button, Dialog } from "@/ui";
import type { ViewMode } from "@/types";
import {
  clearImageSession,
  loadImageSessionImages,
  loadImageSessionSummary,
  saveImageSession,
  type SessionSummary,
} from "@/utils/sessionStore";
import {
  getRotationDegrees,
  getViewerKeyboardAction,
  isTextEditingTarget,
} from "@/utils/viewerKeyboard";
import { getDividerPivot, getDividerPositionFromPivot } from "@/utils/splitGeometry";

type CompareDisplayMode = "side" | "overlay";

function App() {
  const preferences = useAppPreferences();
  const updater = useAutoUpdater();
  const canvasRef = useRef<HTMLDivElement>(null);
  const imageLibrary = useImageLibrary();
  const {
    images,
    selectedId,
    selectedImage,
    compareAImage,
    compareBImage,
    importNotice,
    addImageFiles,
    selectImage,
    setAsImageA,
    setAsImageB,
    renameImage,
    reorderImage,
    undoReorder,
    canUndoReorder,
    restoreImportOrder,
    canRestoreImportOrder,
    deleteImage,
    handleImageLoadError,
    clearImages,
    dismissImportNotice,
  } = imageLibrary;
  const [viewMode, setViewMode] = useState<ViewMode>("compare");
  const [compareMode, setCompareMode] = useState<CompareDisplayMode>("overlay");
  const [comparePosition, setComparePosition] = useState(50);
  const [compareAngle, setCompareAngle] = useState(0);
  const [comparePivot, setComparePivot] = useState({ x: 0.5, y: 0.5 });
  const comparePositionRef = useRef(50);
  const compareAngleRef = useRef(0);
  const comparePivotRef = useRef({ x: 0.5, y: 0.5 });
  const compareStageSizeRef = useRef({ width: 0, height: 0 });
  const [compareStageSize, setCompareStageSize] = useState({ width: 0, height: 0 });
  const [showAbout, setShowAbout] = useState(false);
  const [fullscreenMode, setFullscreenMode] = useState(false);
  const [exportRequest, setExportRequest] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [restorePrompt, setRestorePrompt] = useState<SessionSummary | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [filterFocusRequest, setFilterFocusRequest] = useState(0);
  const [inspectorOpen, setInspectorOpen] = useState(
    () => localStorage.getItem("image-compare-inspector-open") !== "false",
  );
  const [filmstripOpen, setFilmstripOpen] = useState(
    () => localStorage.getItem("image-compare-filmstrip-open") !== "false",
  );
  const imageMetadata = useImageMetadata(images);
  const { t } = useI18n();
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [flipY, setFlipY] = useState(false);
  const [compareHelp, setCompareHelp] = useState("");
  const [showFileNames, setShowFileNames] = useState(
    () => localStorage.getItem("image-compare-show-file-names") !== "false",
  );
  const toggleFileNames = useCallback(() => {
    setShowFileNames((current) => !current);
  }, []);

  useEffect(() => {
    localStorage.setItem("image-compare-show-file-names", String(showFileNames));
  }, [showFileNames]);

  useEffect(() => {
    localStorage.setItem("image-compare-inspector-open", String(inspectorOpen));
  }, [inspectorOpen]);

  useEffect(() => {
    localStorage.setItem("image-compare-filmstrip-open", String(filmstripOpen));
  }, [filmstripOpen]);

  useEffect(() => {
    comparePositionRef.current = comparePosition;
  }, [comparePosition]);

  useEffect(() => {
    compareAngleRef.current = compareAngle;
  }, [compareAngle]);

  const handleCompareStageSize = useCallback(
    (size: { width: number; height: number }) => {
      compareStageSizeRef.current = size;
      setCompareStageSize((current) =>
        current.width === size.width && current.height === size.height ? current : size,
      );

      if (size.width > 0 && size.height > 0) {
        const pivot = comparePivotRef.current;
        const nextPosition = getDividerPositionFromPivot(
          size.width,
          size.height,
          compareAngleRef.current,
          { x: pivot.x * size.width, y: pivot.y * size.height },
        );

        comparePositionRef.current = nextPosition;
        setComparePosition(nextPosition);
      }
    },
    [],
  );

  const handleComparePositionChange = useCallback((nextPosition: number) => {
    const { width, height } = compareStageSizeRef.current;

    if (width > 0 && height > 0) {
      const pivot = getDividerPivot(width, height, nextPosition, compareAngleRef.current);
      const nextPivot = {
        x: Math.min(1, Math.max(0, pivot.x / width)),
        y: Math.min(1, Math.max(0, pivot.y / height)),
      };

      comparePivotRef.current = nextPivot;
      setComparePivot(nextPivot);
    }

    comparePositionRef.current = nextPosition;
    setComparePosition(nextPosition);
  }, []);

  const handleComparePivotChange = useCallback((nextPivot: { x: number; y: number }) => {
    const normalized = {
      x: Math.min(1, Math.max(0, nextPivot.x)),
      y: Math.min(1, Math.max(0, nextPivot.y)),
    };
    comparePivotRef.current = normalized;
    setComparePivot(normalized);

    const { width, height } = compareStageSizeRef.current;

    if (width > 0 && height > 0) {
      const nextPosition = getDividerPositionFromPivot(
        width,
        height,
        compareAngleRef.current,
        { x: normalized.x * width, y: normalized.y * height },
      );

      comparePositionRef.current = nextPosition;
      setComparePosition(nextPosition);
    }
  }, []);

  const handleCompareRotate = useCallback((nextAngle: number) => {
    const { width, height } = compareStageSizeRef.current;

    if (width > 0 && height > 0) {
      const pivot = comparePivotRef.current;
      const nextPosition = getDividerPositionFromPivot(width, height, nextAngle, {
        x: pivot.x * width,
        y: pivot.y * height,
      });

      comparePositionRef.current = nextPosition;
      setComparePosition(nextPosition);
    }

    compareAngleRef.current = nextAngle;
    setCompareAngle(nextAngle);
  }, []);

  const handleCompareRestore = useCallback(
    (nextPosition: number, nextAngle: number, nextPivot: { x: number; y: number }) => {
      comparePositionRef.current = nextPosition;
      compareAngleRef.current = nextAngle;
      comparePivotRef.current = nextPivot;
      setComparePosition(nextPosition);
      setCompareAngle(nextAngle);
      setComparePivot(nextPivot);
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;

    void loadImageSessionSummary().then((summary) => {
      if (cancelled) {
        return;
      }

      if (summary) {
        setRestorePrompt(summary);
      }

      setSessionReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!sessionReady || restorePrompt) {
      return;
    }

    let idleId: number | null = null;
    const timer = window.setTimeout(() => {
      const persist = () => {
        idleId = null;

        if (images.length === 0) {
          void clearImageSession();
        } else {
          void saveImageSession(images);
        }
      };

      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(persist, { timeout: 2000 });
      } else {
        persist();
      }
    }, 800);

    return () => {
      window.clearTimeout(timer);

      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
    };
  }, [images, restorePrompt, sessionReady]);

  async function restoreLastSession() {
    if (!restorePrompt) {
      return;
    }

    setRestorePrompt(null);
    const restored = await loadImageSessionImages();

    if (!restored || restored.length === 0) {
      return;
    }

    const files = restored.map(
      (image, index) =>
        new File([image.blob], image.name, {
          type: image.type,
          lastModified: image.lastModified ?? Date.now() - index,
        }),
    );

    void addImageFiles(
      files,
      restored.map((image) => image.path),
      restored.map((image) => image.id),
    );
  }

  function discardLastSession() {
    setRestorePrompt(null);
    void clearImageSession();
  }

  useEffect(() => {
    const api = window.electronAPI;
    void api?.window?.setFullscreen(fullscreenMode);
  }, [fullscreenMode]);

  useEffect(() => {
    const api = window.electronAPI;

    if (!api?.window?.onFullscreenChange) {
      return;
    }

    return api.window.onFullscreenChange((active) => {
      setFullscreenMode(Boolean(active));
    });
  }, []);

  useEffect(() => {
    function handleFullscreenShortcut(event: KeyboardEvent) {
      if (isTextEditingTarget(event.target) || event.defaultPrevented) {
        return;
      }

      if (event.key === "F11") {
        event.preventDefault();
        setFullscreenMode((current) => !current);
        return;
      }

      if (event.key === "Escape" && fullscreenMode) {
        event.preventDefault();
        setFullscreenMode(false);
      }
    }

    window.addEventListener("keydown", handleFullscreenShortcut);

    return () => {
      window.removeEventListener("keydown", handleFullscreenShortcut);
    };
  }, [fullscreenMode]);

  useEffect(() => {
    const api = window.electronAPI;

    if (!api) {
      return;
    }

    const unsubscribeSettings = api.app.onOpenSettings(() => {
      setShowAbout(false);
      setSettingsOpen(true);
    });
    const unsubscribeAbout = api.app.onOpenAbout(() => {
      setSettingsOpen(false);
      setShowAbout(true);
    });

    return () => {
      unsubscribeSettings();
      unsubscribeAbout();
    };
  }, []);

  useEffect(() => {
    function handleShortcut(event: globalThis.KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) {
        return;
      }

      if (showAbout || settingsOpen || confirmClearOpen) {
        return;
      }

      const key = event.key.toLowerCase();

      if (key === ",") {
        event.preventDefault();
        setSettingsOpen(true);
        return;
      }

      if (key === "b") {
        event.preventDefault();

        if (event.shiftKey) {
          setInspectorOpen((open) => !open);
        } else {
          setLibraryOpen((open) => !open);
        }

        return;
      }

      if (key === "f") {
        event.preventDefault();
        setLibraryOpen(true);
        setFilterFocusRequest((request) => request + 1);
      }
    }

    window.addEventListener("keydown", handleShortcut);

    return () => {
      window.removeEventListener("keydown", handleShortcut);
    };
  }, [confirmClearOpen, settingsOpen, showAbout]);

  useEffect(() => {
    function handleViewShortcut(event: globalThis.KeyboardEvent) {
      if (isTextEditingTarget(event.target)) {
        return;
      }

      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      if (showAbout || settingsOpen || confirmClearOpen) {
        return;
      }

      if (event.key === " ") {
        const target = event.target;

        if (
          target instanceof HTMLElement &&
          target.closest("button, a, input, textarea, select, [role='button']")
        ) {
          return;
        }

        event.preventDefault();
        setFilmstripOpen((open) => !open);
        return;
      }

      if (event.key === "Tab" && !event.shiftKey) {
        if (libraryOpen) {
          return;
        }

        event.preventDefault();
        setShowFileNames((current) => !current);
        return;
      }

      if (event.shiftKey) {
        return;
      }

      if (event.key === "1") {
        event.preventDefault();
        setViewMode("single");
        return;
      }

      if (event.key === "2") {
        event.preventDefault();
        setViewMode("compare");
        setCompareMode("overlay");
        return;
      }

      if (event.key === "3") {
        event.preventDefault();
        setViewMode("grid");
        return;
      }

      if (event.key.toLowerCase() === "v" && viewMode === "compare") {
        event.preventDefault();
        setCompareMode((current) => (current === "side" ? "overlay" : "side"));
      }
    }

    window.addEventListener("keydown", handleViewShortcut);

    return () => {
      window.removeEventListener("keydown", handleViewShortcut);
    };
  }, [confirmClearOpen, libraryOpen, settingsOpen, showAbout, viewMode]);

  /*
   * A/BCompareView 内部保存着“同步 / 调整 A / 调整 B”状态，
   * 因此由子组件把当前操作提示传给底部状态栏。
   */
  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const preventCanvasWheelDefault = (event: globalThis.WheelEvent) => {
      if (viewMode !== "grid") {
        event.preventDefault();
      }
    };

    canvas.addEventListener("wheel", preventCanvasWheelDefault, {
      passive: false,
    });

    return () => {
      canvas.removeEventListener("wheel", preventCanvasWheelDefault);
    };
  }, [viewMode]);

  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [pan, setPan] = useState({
    x: 0,
    y: 0,
  });

  const [isPanning, setIsPanning] = useState(false);

  const { schedule: schedulePan, flush: flushPan } = useFrameScheduler<{
    x: number;
    y: number;
  }>((nextPan) => setPan(nextPan));

  const handleFiles = useCallback(
    (files: FileList) => {
      void addImageFiles(files);
    },
    [addImageFiles],
  );
  const toggleLibrary = useCallback(() => setLibraryOpen((open) => !open), []);
  const toggleInspector = useCallback(() => setInspectorOpen((open) => !open), []);
  const closeInspector = useCallback(() => setInspectorOpen(false), []);
  const closeLibrary = useCallback(() => setLibraryOpen(false), []);
  const toggleFilmstrip = useCallback(() => setFilmstripOpen((open) => !open), []);
  const toggleFullscreen = useCallback(
    () => setFullscreenMode((current) => !current),
    [],
  );
  const openSettings = useCallback(() => {
    setShowAbout(false);
    setSettingsOpen(true);
  }, []);
  const openAbout = useCallback(() => {
    setSettingsOpen(false);
    setShowAbout(true);
  }, []);
  const openClearConfirm = useCallback(() => setConfirmClearOpen(true), []);
  const requestExport = useCallback(() => setExportRequest((request) => request + 1), []);

  const selectImageWithReset = useCallback(
    (imageId: string) => {
      selectImage(imageId);
      setZoom(100);
      setRotation(0);
      setFlipX(false);
      setFlipY(false);
      setPan({ x: 0, y: 0 });
      setIsPanning(false);
      singleUndoRef.current = [];
    },
    [selectImage],
  );

  const openImageInSingleView = useCallback(
    (imageId: string) => {
      selectImageWithReset(imageId);
      setViewMode("single");
    },
    [selectImageWithReset],
  );

  const swapCompareImages = useCallback(() => {
    if (compareAImage && compareBImage) {
      setAsImageA(compareBImage.id);
    }
  }, [compareAImage, compareBImage, setAsImageA]);

  useEffect(() => {
    function handleSingleImageCycle(event: globalThis.KeyboardEvent) {
      if (
        viewMode !== "single" ||
        isTextEditingTarget(event.target) ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        showAbout ||
        settingsOpen ||
        confirmClearOpen ||
        images.length < 2 ||
        event.key.toLowerCase() !== "c"
      ) {
        return;
      }

      event.preventDefault();

      const currentIndex = images.findIndex((image) => image.id === selectedId);
      const nextIndex = event.shiftKey
        ? currentIndex <= 0
          ? images.length - 1
          : currentIndex - 1
        : currentIndex < 0 || currentIndex >= images.length - 1
          ? 0
          : currentIndex + 1;

      selectImageWithReset(images[nextIndex].id);
    }

    window.addEventListener("keydown", handleSingleImageCycle);

    return () => {
      window.removeEventListener("keydown", handleSingleImageCycle);
    };
  }, [
    confirmClearOpen,
    images,
    selectedId,
    selectImageWithReset,
    settingsOpen,
    showAbout,
    viewMode,
  ]);

  useEffect(() => {
    function handleSwapShortcut(event: globalThis.KeyboardEvent) {
      if (
        isTextEditingTarget(event.target) ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey ||
        showAbout ||
        settingsOpen ||
        confirmClearOpen ||
        viewMode !== "compare"
      ) {
        return;
      }

      if (event.key.toLowerCase() === "c") {
        event.preventDefault();
        swapCompareImages();
      }
    }

    window.addEventListener("keydown", handleSwapShortcut);

    return () => {
      window.removeEventListener("keydown", handleSwapShortcut);
    };
  }, [confirmClearOpen, settingsOpen, showAbout, swapCompareImages, viewMode]);

  const panStartRef = useRef({
    mouseX: 0,
    mouseY: 0,
    panX: 0,
    panY: 0,
  });
  const singleUndoRef = useRef<
    Array<{
      zoom: number;
      rotation: number;
      flipX: boolean;
      flipY: boolean;
      pan: { x: number; y: number };
    }>
  >([]);

  useEffect(() => {
    function handleWindowKeyDown(event: KeyboardEvent) {
      if (isTextEditingTarget(event.target)) {
        return;
      }

      const action = getViewerKeyboardAction({
        key: event.key,
        viewMode,
        imageCount: images.length,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
      });

      if (!action) {
        return;
      }

      if (action === "stop-panning") {
        setIsPanning(false);
        return;
      }

      event.preventDefault();

      if (action === "zoom-in") {
        setZoom((currentZoom) => Math.min(currentZoom + 10, 500));
        return;
      }

      if (action === "zoom-out") {
        setZoom((currentZoom) => Math.max(currentZoom - 10, 10));
        return;
      }

      if (action === "undo") {
        undoSingleReset();
        return;
      }

      if (action === "flip-horizontal") {
        setFlipX((current) => !current);
        return;
      }

      if (action === "flip-vertical") {
        setFlipY((current) => !current);
        return;
      }

      if (action === "rotate-clockwise" || action === "rotate-counter-clockwise") {
        const degrees = getRotationDegrees(event);

        setRotation((currentRotation) => {
          const nextRotation =
            action === "rotate-clockwise"
              ? currentRotation + degrees
              : currentRotation - degrees;

          return (nextRotation + 360) % 360;
        });
        return;
      }

      if (action === "fit-view") {
        fitSingleView();
        return;
      }

      if (action === "reset-view" || action === "reset-all") {
        resetSingleView();
        return;
      }

      const currentIndex = images.findIndex((image) => image.id === selectedId);

      if (action === "select-previous") {
        const previousIndex = currentIndex <= 0 ? images.length - 1 : currentIndex - 1;

        selectImageWithReset(images[previousIndex].id);
        return;
      }

      const nextIndex =
        currentIndex < 0 || currentIndex >= images.length - 1 ? 0 : currentIndex + 1;

      selectImageWithReset(images[nextIndex].id);
    }

    window.addEventListener("keydown", handleWindowKeyDown);

    return () => {
      window.removeEventListener("keydown", handleWindowKeyDown);
    };
  }, [
    images,
    resetSingleView,
    selectImageWithReset,
    selectedId,
    undoSingleReset,
    fitSingleView,
    viewMode,
  ]);

  function handleDragEnter(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingFiles(true);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "copy";
    setIsDraggingFiles(true);
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();

    const nextElement = event.relatedTarget as Node | null;

    if (!nextElement || !event.currentTarget.contains(nextElement)) {
      setIsDraggingFiles(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingFiles(false);

    if (event.dataTransfer.files.length > 0) {
      addImageFiles(event.dataTransfer.files);
    }
  }

  function handleClear() {
    clearImages();
    setZoom(100);
    setRotation(0);
    setFlipX(false);
    setFlipY(false);
    setComparePosition(50);
    setCompareAngle(0);
    singleUndoRef.current = [];
    setPan({
      x: 0,
      y: 0,
    });
    setIsPanning(false);
  }

  function zoomIn() {
    setZoom((currentZoom) => Math.min(currentZoom + 10, 500));
  }

  function zoomOut() {
    setZoom((currentZoom) => Math.max(currentZoom - 10, 10));
  }

  function fitSingleView() {
    singleUndoRef.current.push({
      zoom,
      rotation,
      flipX,
      flipY,
      pan: { ...pan },
    });

    if (singleUndoRef.current.length > 30) {
      singleUndoRef.current.shift();
    }

    setZoom(100);
    setPan({ x: 0, y: 0 });
    setIsPanning(false);
  }

  function resetSingleView() {
    singleUndoRef.current.push({
      zoom,
      rotation,
      flipX,
      flipY,
      pan: { ...pan },
    });

    if (singleUndoRef.current.length > 30) {
      singleUndoRef.current.shift();
    }

    setZoom(100);
    setRotation(0);
    setFlipX(false);
    setFlipY(false);
    setPan({
      x: 0,
      y: 0,
    });
    setIsPanning(false);
  }

  function undoSingleReset() {
    const snapshot = singleUndoRef.current.pop();

    if (!snapshot) {
      return;
    }

    setZoom(snapshot.zoom);
    setRotation(snapshot.rotation);
    setFlipX(snapshot.flipX);
    setFlipY(snapshot.flipY);
    setPan(snapshot.pan);
    setIsPanning(false);
  }

  function resetView() {
    resetSingleView();
  }

  function handleCanvasWheel(event: ReactWheelEvent<HTMLDivElement>) {
    if (viewMode !== "single") {
      return;
    }

    const zoomStep = event.deltaY < 0 ? 10 : -10;
    const nextZoom = Math.min(Math.max(zoom + zoomStep, 10), 500);

    if (nextZoom === zoom) {
      return;
    }

    const target = event.target;

    const zoomViewport =
      target instanceof Element
        ? target.closest(".single-view, .compare-image-area, .overlay-stage")
        : null;

    const viewportRect = (
      zoomViewport instanceof HTMLElement ? zoomViewport : event.currentTarget
    ).getBoundingClientRect();

    const pointerX = event.clientX - (viewportRect.left + viewportRect.width / 2);

    const pointerY = event.clientY - (viewportRect.top + viewportRect.height / 2);

    const scaleRatio = nextZoom / zoom;

    setPan((currentPan) => ({
      x: pointerX - (pointerX - currentPan.x) * scaleRatio,
      y: pointerY - (pointerY - currentPan.y) * scaleRatio,
    }));

    setZoom(nextZoom);
  }

  function handleCanvasMouseDown(event: ReactMouseEvent<HTMLDivElement>) {
    if (viewMode !== "single") {
      return;
    }

    if (event.button !== 0) {
      return;
    }

    const target = event.target as HTMLElement;

    const isOverlayRange = target.classList.contains("overlay-range");

    /*
     * 重叠对比模式下：
     * 普通左键负责拖动分割线；
     * Shift + 左键负责平移图片。
     */
    if (isOverlayRange && !event.shiftKey) {
      return;
    }

    event.preventDefault();

    if (isOverlayRange && event.shiftKey) {
      event.preventDefault();
    }

    panStartRef.current = {
      mouseX: event.clientX,
      mouseY: event.clientY,
      panX: pan.x,
      panY: pan.y,
    };

    setIsPanning(true);
  }

  function handleCanvasMouseMove(event: ReactMouseEvent<HTMLDivElement>) {
    if (!isPanning) {
      return;
    }

    event.preventDefault();

    const moveX = event.clientX - panStartRef.current.mouseX;

    const moveY = event.clientY - panStartRef.current.mouseY;

    schedulePan({
      x: panStartRef.current.panX + moveX,
      y: panStartRef.current.panY + moveY,
    });
  }

  function handleCanvasMouseUp() {
    flushPan();
    setIsPanning(false);
  }
  function handleCanvasDoubleClick(event: ReactMouseEvent<HTMLDivElement>) {
    if (viewMode !== "single") {
      return;
    }

    const target = event.target as HTMLElement;

    /*
     * 双击重叠对比的分割线时不执行复位，
     * 避免影响分割线自身的操作。
     */
    if (target.classList.contains("overlay-range")) {
      return;
    }

    setZoom(100);
    setPan({
      x: 0,
      y: 0,
    });
    setRotation(0);
    setIsPanning(false);
  }
  function handleRotateClockwise() {
    if (viewMode !== "single") {
      return;
    }

    setRotation((currentRotation) => (currentRotation + 90) % 360);
  }

  function handleRotateCounterClockwise() {
    if (viewMode !== "single") {
      return;
    }

    setRotation((currentRotation) => (currentRotation - 90 + 360) % 360);
  }
  const totalSize = images.reduce((total, image) => total + image.size, 0);

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden bg-app-bg text-app-text"
      data-ui="next"
      data-fullscreen={fullscreenMode ? "true" : "false"}
    >
      <WorkbenchTopBar
        theme={preferences.resolvedTheme}
        viewMode={viewMode}
        imageCount={images.length}
        hasImages={images.length > 0}
        onViewModeChange={setViewMode}
        onToggleTheme={preferences.toggleTheme}
        onFiles={handleFiles}
        onClear={openClearConfirm}
        libraryOpen={libraryOpen}
        onToggleLibrary={toggleLibrary}
        inspectorOpen={inspectorOpen}
        onToggleInspector={toggleInspector}
        fullscreen={fullscreenMode}
        onToggleFullscreen={toggleFullscreen}
        onOpenSettings={openSettings}
        onAbout={openAbout}
        onExport={requestExport}
        exportDisabled={viewMode !== "compare" || !compareAImage || !compareBImage}
      />

      {importNotice ? (
        <div className="pointer-events-none fixed top-14 left-1/2 z-50 -translate-x-1/2">
          <div className="pointer-events-auto">
            <ImportNotice message={importNotice} onDismiss={dismissImportNotice} />
          </div>
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1">
        <aside
          className="wb-library shrink-0 overflow-hidden border-r border-app-border bg-app-surface"
          style={{ width: libraryOpen ? "20rem" : "0px", opacity: libraryOpen ? 1 : 0 }}
          aria-label={t("library")}
          aria-hidden={!libraryOpen}
          inert={!libraryOpen}
          data-testid="library-panel"
          data-open={libraryOpen ? "true" : "false"}
        >
          <div className="wb-library-content flex h-full shrink-0 flex-col">
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-app-border px-4">
              <h2 className="text-title font-semibold text-app-text">{t("library")}</h2>
              <IconButton size="sm" label={t("close")} onClick={closeLibrary}>
                <X size={16} aria-hidden="true" />
              </IconButton>
            </div>
            <div className="min-h-0 flex-1">
              <ImageSidebar
                images={images}
                selectedImageId={selectedImage?.id ?? null}
                compareAId={compareAImage?.id ?? null}
                compareBId={compareBImage?.id ?? null}
                onSelect={selectImageWithReset}
                onSetAsA={setAsImageA}
                onSetAsB={setAsImageB}
                onRenameImage={renameImage}
                onReorder={reorderImage}
                onUndoReorder={undoReorder}
                canUndoReorder={canUndoReorder}
                onRestoreImportOrder={restoreImportOrder}
                canRestoreImportOrder={canRestoreImportOrder}
                onDelete={deleteImage}
                onImageLoadError={handleImageLoadError}
                filterFocusRequest={filterFocusRequest}
              />
            </div>
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <ViewerToolbar
            viewMode={viewMode}
            zoom={zoom}
            rotation={rotation}
            onZoomOut={zoomOut}
            onZoomIn={zoomIn}
            onReset={resetView}
            onRotate={handleRotateClockwise}
            onRotateCounterClockwise={handleRotateCounterClockwise}
            onFit={fitSingleView}
            flipX={flipX}
            flipY={flipY}
            onFlipHorizontal={() => setFlipX((current) => !current)}
            onFlipVertical={() => setFlipY((current) => !current)}
            showFileNames={showFileNames}
            onToggleFileNames={toggleFileNames}
          />

          <CanvasRuler
            cursorActive={viewMode === "compare" && compareMode === "overlay"}
            width={compareStageSize.width}
            height={compareStageSize.height}
            angle={compareAngle}
            pivot={comparePivot}
          />

          <div
            ref={canvasRef}
            className={[
              "canvas",
              isDraggingFiles ? "dragging-files" : "",
              isPanning ? "is-panning" : "",
              viewMode !== "grid" ? "can-pan" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onWheel={handleCanvasWheel}
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onMouseLeave={handleCanvasMouseUp}
            onDoubleClick={handleCanvasDoubleClick}
            tabIndex={0}
          >
            {images.length === 0 ? (
              <EmptyState />
            ) : (
              <>
                {viewMode === "single" && selectedImage && (
                  <SingleImageView
                    image={selectedImage}
                    metadata={imageMetadata[selectedImage.id]}
                    showFileName={showFileNames}
                    rotation={rotation}
                    onImageLoadError={handleImageLoadError}
                    transform={`translate(${pan.x}px, ${pan.y}px) scale(${
                      zoom / 100
                    }) rotate(${rotation}deg) scaleX(${flipX ? -1 : 1}) scaleY(${
                      flipY ? -1 : 1
                    })`}
                  />
                )}

                {viewMode === "compare" && (
                  <ABCompareView
                    imageA={compareAImage}
                    imageB={compareBImage}
                    compareMode={compareMode}
                    onCompareModeChange={setCompareMode}
                    comparePosition={comparePosition}
                    onComparePositionChange={handleComparePositionChange}
                    compareAngle={compareAngle}
                    comparePivot={comparePivot}
                    onCompareAngleChange={setCompareAngle}
                    onCompareRotate={handleCompareRotate}
                    onComparePivotChange={handleComparePivotChange}
                    onCompareRestore={handleCompareRestore}
                    onStageSizeChange={handleCompareStageSize}
                    onHelpChange={setCompareHelp}
                    showFileNames={showFileNames}
                    imagesMetadata={imageMetadata}
                    onImageLoadError={handleImageLoadError}
                    onToggleFileNames={toggleFileNames}
                    onSwapImages={swapCompareImages}
                    exportRequestSignal={exportRequest}
                  />
                )}
                {viewMode === "grid" && (
                  <MultiCompareView
                    images={images}
                    metadata={imageMetadata}
                    selectedImageId={selectedImage?.id ?? null}
                    showFileNames={showFileNames}
                    onSelectImage={selectImageWithReset}
                    onOpenImage={openImageInSingleView}
                    onImageLoadError={handleImageLoadError}
                    onToggleFileNames={toggleFileNames}
                  />
                )}
              </>
            )}
          </div>

          <Filmstrip
            open={filmstripOpen}
            onToggle={toggleFilmstrip}
            images={images}
            selectedId={selectedImage?.id ?? null}
            compareAId={compareAImage?.id ?? null}
            compareBId={compareBImage?.id ?? null}
            viewMode={viewMode}
            metadata={imageMetadata}
            onSelect={selectImageWithReset}
            onSetA={setAsImageA}
            onSetB={setAsImageB}
            onReorder={reorderImage}
            onRename={renameImage}
            onToggleLibrary={toggleLibrary}
          />
        </main>

        <Inspector
          images={images}
          selectedImage={selectedImage}
          compareAImage={compareAImage}
          compareBImage={compareBImage}
          viewMode={viewMode}
          zoom={zoom}
          comparePosition={comparePosition}
          compareAngle={compareAngle}
          onCompareAngleChange={handleCompareRotate}
          compareHelp={compareHelp}
          metadata={imageMetadata}
          onDelete={deleteImage}
          open={inspectorOpen}
          onClose={closeInspector}
        />
      </div>

      <WorkbenchStatusBar
        imageCount={images.length}
        totalSize={totalSize}
        viewMode={viewMode}
        zoom={zoom}
        selectedImage={selectedImage}
        compareBImage={compareBImage}
        metadata={imageMetadata}
      />

      {fullscreenMode ? (
        <IconButton
          className="fixed right-3 bottom-3 z-40 border border-app-border bg-app-overlay text-app-overlay-text opacity-45 hover:bg-app-overlay hover:opacity-100"
          size="sm"
          label={t("exitFullscreen")}
          shortcut="Esc / F11"
          data-testid="fullscreen-exit"
          onClick={() => setFullscreenMode(false)}
        >
          <Minimize2 size={15} aria-hidden="true" />
        </IconButton>
      ) : null}

      {showAbout && (
        <AboutModal
          onClose={() => setShowAbout(false)}
          preferences={preferences}
          updater={updater}
        />
      )}

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        preferences={preferences}
      />

      <Dialog
        open={Boolean(restorePrompt)}
        onClose={discardLastSession}
        title={t("restoreTitle")}
        description={t("restoreDescription")}
        closeLabel={t("close")}
        footer={
          <>
            <Button variant="secondary" onClick={discardLastSession}>
              {t("restoreDiscard")}
            </Button>
            <Button variant="primary" onClick={restoreLastSession}>
              {t("restoreAction")}
            </Button>
          </>
        }
      >
        <p className="text-body text-app-muted">
          {restorePrompt?.count ?? 0} {t("imageUnit")}
        </p>
      </Dialog>

      <Dialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title={t("clearTitle")}
        description={t("clearDescription")}
        closeLabel={t("close")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmClearOpen(false)}>
              {t("cancel")}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                handleClear();
                setConfirmClearOpen(false);
              }}
            >
              {t("clearConfirm")}
            </Button>
          </>
        }
      >
        <p className="text-body text-app-muted">
          {images.length} {t("imageUnit")}
        </p>
      </Dialog>
    </div>
  );
}

export default App;
