export const MAX_THUMBNAIL_DIMENSION = 160;
export const THUMBNAIL_CONCURRENCY = 2;

type ImageObjectUrls = {
  url: string;
  thumbnailUrl?: string;
};

export function revokeImageObjectUrls(
  image: ImageObjectUrls,
  revoke: (url: string) => void = URL.revokeObjectURL.bind(URL),
) {
  if (image.thumbnailUrl && image.thumbnailUrl !== image.url) {
    revoke(image.thumbnailUrl);
  }

  revoke(image.url);
}

export function getContainedThumbnailSize(
  width: number,
  height: number,
  maxDimension = MAX_THUMBNAIL_DIMENSION,
) {
  if (width <= 0 || height <= 0 || maxDimension <= 0) {
    return null;
  }

  const scale = Math.min(1, maxDimension / Math.max(width, height));

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export type ImageThumbnailResult = {
  blob: Blob;
  width: number;
  height: number;
};

export async function createImageThumbnail(
  file: File,
): Promise<ImageThumbnailResult | null> {
  if (typeof createImageBitmap !== "function") {
    return null;
  }

  const bitmap = await createImageBitmap(file);

  try {
    const width = bitmap.width;
    const height = bitmap.height;
    const size = getContainedThumbnailSize(width, height);

    if (!size) {
      return null;
    }

    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d", { alpha: true });

    if (!context) {
      return null;
    }

    context.drawImage(bitmap, 0, 0, size.width, size.height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/webp", 0.82);
    });

    return blob ? { blob, width, height } : null;
  } finally {
    bitmap.close();
  }
}

export function probeImageDimensions(
  url: string,
): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const probe = new Image();
    probe.onload = () => {
      resolve(
        probe.naturalWidth > 0 && probe.naturalHeight > 0
          ? { width: probe.naturalWidth, height: probe.naturalHeight }
          : null,
      );
    };
    probe.onerror = () => resolve(null);
    probe.src = url;
  });
}

type AsyncTask = () => Promise<void>;

export class AsyncTaskQueue {
  private activeTasks = 0;
  private paused = false;
  private readonly pendingTasks: AsyncTask[] = [];
  private readonly concurrency: number;

  constructor(concurrency: number) {
    if (!Number.isInteger(concurrency) || concurrency < 1) {
      throw new Error("Concurrency must be a positive integer");
    }

    this.concurrency = concurrency;
  }

  enqueue(task: AsyncTask) {
    this.pendingTasks.push(task);
    this.startPendingTasks();
  }

  pause() {
    this.paused = true;
  }

  resume() {
    if (!this.paused) {
      return;
    }

    this.paused = false;
    this.startPendingTasks();
  }

  clear() {
    this.pendingTasks.length = 0;
  }

  private startPendingTasks() {
    if (this.paused) {
      return;
    }

    while (this.activeTasks < this.concurrency && this.pendingTasks.length > 0) {
      const task = this.pendingTasks.shift();

      if (!task) {
        return;
      }

      this.activeTasks += 1;
      void task()
        .catch(() => undefined)
        .finally(() => {
          this.activeTasks -= 1;
          this.startPendingTasks();
        });
    }
  }
}
