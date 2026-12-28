import { useCallback, useEffect, useRef, useState } from "react";
import {
  getCompareAImage,
  getCompareBImage,
  getSelectedImage,
  imageLibraryReducer,
  INITIAL_IMAGE_LIBRARY_STATE,
  type ImageLibraryAction,
  type ImageLibraryState,
} from "@/state/imageLibraryState";
import type { LocalImage } from "@/types";
import { useI18n } from "@/useI18n";
import {
  MAX_IMAGE_COUNT,
  MAX_IMAGE_FILE_MIB,
  MAX_TOTAL_IMAGE_MIB,
  selectImportableImages,
} from "@/utils/imageImport";
import {
  AsyncTaskQueue,
  createImageThumbnail,
  probeImageDimensions,
  revokeImageObjectUrls,
  THUMBNAIL_CONCURRENCY,
  type ImageThumbnailResult,
} from "@/utils/imageThumbnail";

function createImageId(file: File, index: number) {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${index}-${file.name}`;
}

function getSourcePath(file: File) {
  try {
    return window.electronAPI?.files.getPathForFile(file) || undefined;
  } catch {
    return undefined;
  }
}

export function useImageLibrary() {
  const { t } = useI18n();
  const stateRef = useRef<ImageLibraryState>(INITIAL_IMAGE_LIBRARY_STATE);
  const [state, setState] = useState<ImageLibraryState>(INITIAL_IMAGE_LIBRARY_STATE);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const previousOrderRef = useRef<string[] | null>(null);
  const importOrderRef = useRef<string[]>([]);
  const [canUndoReorder, setCanUndoReorder] = useState(false);
  const [canRestoreImportOrder, setCanRestoreImportOrder] = useState(false);
  const [thumbnailQueue] = useState(() => new AsyncTaskQueue(THUMBNAIL_CONCURRENCY));

  const updateCanRestoreImportOrder = useCallback(() => {
    const currentOrder = stateRef.current.images.map((image) => image.id);
    const importOrder = importOrderRef.current;

    setCanRestoreImportOrder(
      currentOrder.length === importOrder.length &&
        currentOrder.some((imageId, index) => imageId !== importOrder[index]),
    );
  }, []);

  const applyAction = useCallback((action: ImageLibraryAction) => {
    const nextState = imageLibraryReducer(stateRef.current, action);
    stateRef.current = nextState;
    setState(nextState);
  }, []);

  useEffect(() => {
    return () => {
      stateRef.current.images.forEach((image) => {
        revokeImageObjectUrls(image);
      });
      thumbnailQueue.clear();
      stateRef.current = INITIAL_IMAGE_LIBRARY_STATE;
      importOrderRef.current = [];
      previousOrderRef.current = null;
    };
  }, [thumbnailQueue]);

  // Decoding thumbnails for 100 images is heavy background work; pause it while
  // the window is hidden (for example when minimized to the tray).
  useEffect(() => {
    function syncQueueVisibility() {
      if (document.visibilityState === "hidden") {
        thumbnailQueue.pause();
      } else {
        thumbnailQueue.resume();
      }
    }

    syncQueueVisibility();
    document.addEventListener("visibilitychange", syncQueueVisibility);

    return () => {
      document.removeEventListener("visibilitychange", syncQueueVisibility);
    };
  }, [thumbnailQueue]);

  const deleteImage = useCallback(
    (imageId: string) => {
      const target = stateRef.current.images.find((image) => image.id === imageId);

      if (!target) {
        return;
      }

      previousOrderRef.current = null;
      setCanUndoReorder(false);
      importOrderRef.current = importOrderRef.current.filter(
        (currentId) => currentId !== imageId,
      );
      revokeImageObjectUrls(target);
      applyAction({ type: "delete", imageId });
      updateCanRestoreImportOrder();
    },
    [applyAction, updateCanRestoreImportOrder],
  );

  const handleImageLoadError = useCallback(
    (imageId: string) => {
      if (!stateRef.current.images.some((image) => image.id === imageId)) {
        return;
      }

      setImportNotice(t("imageLoadFailed"));
      deleteImage(imageId);
    },
    [deleteImage, t],
  );

  const addImageFiles = useCallback(
    (
      fileList: FileList | File[],
      sourcePaths?: readonly (string | undefined)[],
      sourceIds?: readonly (string | undefined)[],
    ) => {
      const files = Array.from(fileList);
      const pathByFile = new Map<File, string | undefined>();

      files.forEach((file, index) => {
        pathByFile.set(file, sourcePaths?.[index]);
      });

      const selection = selectImportableImages(
        files,
        stateRef.current.images.length,
        stateRef.current.images.reduce((total, image) => total + image.size, 0),
      );
      const notices: string[] = [];

      if (selection.rejectedType > 0) {
        notices.push(`${t("unsupportedImagesSkipped")}: ${selection.rejectedType}`);
      }

      if (selection.rejectedSize > 0) {
        notices.push(
          `${t("oversizedImagesSkipped")} (${MAX_IMAGE_FILE_MIB} MiB): ${selection.rejectedSize}`,
        );
      }

      if (selection.rejectedCount > 0) {
        notices.push(
          `${t("imageCountLimitReached")} (${MAX_IMAGE_COUNT}): ${selection.rejectedCount}`,
        );
      }

      if (selection.rejectedTotalSize > 0) {
        notices.push(
          `${t("totalImageSizeLimitReached")} (${MAX_TOTAL_IMAGE_MIB} MiB): ${selection.rejectedTotalSize}`,
        );
      }

      setImportNotice(notices.length > 0 ? notices.join(" · ") : null);

      if (selection.accepted.length === 0) {
        return;
      }

      const existingIds = new Set(stateRef.current.images.map((image) => image.id));
      const images: LocalImage[] = selection.accepted.map((file, index) => {
        const preservedId = sourceIds?.[index];

        return {
          id:
            preservedId && !existingIds.has(preservedId)
              ? preservedId
              : createImageId(file, index),
          name: file.name,
          url: URL.createObjectURL(file),
          size: file.size,
          path: pathByFile.get(file) ?? getSourcePath(file),
          mimeType: file.type || undefined,
          lastModified: file.lastModified || undefined,
          sourceFile: file,
        };
      });

      previousOrderRef.current = null;
      setCanUndoReorder(false);
      importOrderRef.current.push(...images.map((image) => image.id));
      applyAction({ type: "add", images });
      updateCanRestoreImportOrder();

      images.forEach((image, index) => {
        const file = selection.accepted[index];
        const stillExists = () =>
          stateRef.current.images.some(({ id }) => id === image.id);

        thumbnailQueue.enqueue(async () => {
          if (!stillExists()) {
            return;
          }

          let thumbnail: ImageThumbnailResult | null = null;

          try {
            // One decode yields both the thumbnail and the source dimensions,
            // so no second full-size probe is needed.
            thumbnail = await createImageThumbnail(file);
          } catch {
            thumbnail = null;
          }

          if (thumbnail) {
            const thumbnailUrl = URL.createObjectURL(thumbnail.blob);

            if (!stillExists()) {
              URL.revokeObjectURL(thumbnailUrl);
              return;
            }

            applyAction({
              type: "set-thumbnail",
              imageId: image.id,
              thumbnailUrl,
              width: thumbnail.width,
              height: thumbnail.height,
            });
            return;
          }

          const dimensions = await probeImageDimensions(image.url);

          if (!stillExists()) {
            return;
          }

          if (dimensions) {
            applyAction({
              type: "set-metadata",
              imageId: image.id,
              width: dimensions.width,
              height: dimensions.height,
            });
            return;
          }

          handleImageLoadError(image.id);
        });
      });
    },
    [applyAction, handleImageLoadError, t, thumbnailQueue, updateCanRestoreImportOrder],
  );

  const selectImage = useCallback(
    (imageId: string) => applyAction({ type: "select", imageId }),
    [applyAction],
  );
  const setAsImageA = useCallback(
    (imageId: string) => applyAction({ type: "set-a", imageId }),
    [applyAction],
  );
  const setAsImageB = useCallback(
    (imageId: string) => applyAction({ type: "set-b", imageId }),
    [applyAction],
  );
  const renameImage = useCallback(
    (imageId: string, name: string) => {
      if (!name.trim()) {
        return;
      }

      applyAction({ type: "rename", imageId, name });
    },
    [applyAction],
  );
  const reorderImage = useCallback(
    (imageId: string, toIndex: number) => {
      const currentImages = stateRef.current.images;
      const fromIndex = currentImages.findIndex((image) => image.id === imageId);

      if (fromIndex < 0) {
        return;
      }

      const insertionIndex = Math.min(currentImages.length, Math.max(0, toIndex));
      const finalIndex = fromIndex < insertionIndex ? insertionIndex - 1 : insertionIndex;

      if (finalIndex === fromIndex) {
        return;
      }

      previousOrderRef.current = currentImages.map((image) => image.id);
      setCanUndoReorder(true);
      applyAction({ type: "reorder", imageId, toIndex });
      updateCanRestoreImportOrder();
    },
    [applyAction, updateCanRestoreImportOrder],
  );
  const undoReorder = useCallback(() => {
    const imageIds = previousOrderRef.current;

    if (!imageIds) {
      return;
    }

    applyAction({ type: "restore-order", imageIds });
    previousOrderRef.current = null;
    setCanUndoReorder(false);
    updateCanRestoreImportOrder();
  }, [applyAction, updateCanRestoreImportOrder]);
  const restoreImportOrder = useCallback(() => {
    if (!canRestoreImportOrder) {
      return;
    }

    previousOrderRef.current = stateRef.current.images.map((image) => image.id);
    setCanUndoReorder(true);
    applyAction({
      type: "restore-order",
      imageIds: importOrderRef.current,
    });
    updateCanRestoreImportOrder();
  }, [applyAction, canRestoreImportOrder, updateCanRestoreImportOrder]);

  const clearImages = useCallback(() => {
    stateRef.current.images.forEach((image) => {
      revokeImageObjectUrls(image);
    });
    thumbnailQueue.clear();
    applyAction({ type: "clear" });
    previousOrderRef.current = null;
    importOrderRef.current = [];
    setCanUndoReorder(false);
    setCanRestoreImportOrder(false);
    setImportNotice(null);
  }, [applyAction, thumbnailQueue]);

  return {
    images: state.images,
    selectedId: state.selectedId,
    selectedImage: getSelectedImage(state),
    compareAImage: getCompareAImage(state),
    compareBImage: getCompareBImage(state),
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
    dismissImportNotice: () => setImportNotice(null),
  };
}
