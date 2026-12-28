import { GIFEncoder, applyPalette, quantize } from "gifenc";
import type { LocalImage } from "@/types";
import type { TransformState } from "./imageTransforms";
import {
  getDividerNormal,
  getDividerPivot,
  getOverlayClipPolygon,
} from "./splitGeometry";

export type ExportBackground = "black" | "white";
export type ExportLayout = "side" | "overlay";
export type ExportNamePosition = "bottom" | "top";
export type AnimationFormat = "gif" | "mp4" | "webm";
export type AnimationAxis = "horizontal" | "vertical";
export type ExportKind = "png" | "gif" | "mp4" | "webm";

export type ComparisonExportImages = {
  imageA: HTMLImageElement;
  imageB: HTMLImageElement;
  nameA: string;
  nameB: string;
};

export type ComparisonExportOptions = {
  layout: ExportLayout;
  background: ExportBackground;
  showNames: boolean;
  showBadges: boolean;
  namePosition: ExportNamePosition;
  dividerWidth: number;
  width: number;
  height: number;
  position: number;
  angle: number;
  pivot?: { x: number; y: number };
  transformA: TransformState;
  transformB: TransformState;
};

const EXPORT_SCALE = 2;
const LABEL_HEIGHT = 52;

export function loadExportImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image could not be loaded for export"));
    image.src = url;
  });
}

export async function loadComparisonImages(
  imageA: LocalImage,
  imageB: LocalImage,
): Promise<ComparisonExportImages> {
  const [loadedA, loadedB] = await Promise.all([
    loadExportImage(imageA.url),
    loadExportImage(imageB.url),
  ]);

  return {
    imageA: loadedA,
    imageB: loadedB,
    nameA: imageA.name,
    nameB: imageB.name,
  };
}

export function getExportDimensions(
  width: number,
  height: number,
  layout: ExportLayout,
  images?: ComparisonExportImages,
  topLabels = false,
) {
  const safeWidth = Math.max(1, Math.round(width));
  const safeHeight = Math.max(1, Math.round(height));

  if (layout === "overlay") {
    return {
      width: safeWidth * EXPORT_SCALE,
      height: safeHeight * EXPORT_SCALE,
      labelHeight: 0,
    };
  }

  const outputWidth = safeWidth * EXPORT_SCALE;
  const panelWidth = outputWidth / 2;
  const aspectA =
    images && images.imageA.naturalHeight > 0
      ? images.imageA.naturalWidth / images.imageA.naturalHeight
      : 0;
  const aspectB =
    images && images.imageB.naturalHeight > 0
      ? images.imageB.naturalWidth / images.imageB.naturalHeight
      : 0;
  const imageHeight =
    aspectA > 0 || aspectB > 0
      ? Math.max(
          aspectA > 0 ? panelWidth / aspectA : 0,
          aspectB > 0 ? panelWidth / aspectB : 0,
        )
      : safeHeight * EXPORT_SCALE;
  const labelHeight = topLabels ? LABEL_HEIGHT * EXPORT_SCALE : 0;

  return {
    width: outputWidth,
    height: Math.round(labelHeight + imageHeight),
    labelHeight,
  };
}

export type ExportContentRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

function containedImageRect(
  image: HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number,
): ExportContentRect | null {
  const naturalWidth = image.naturalWidth || image.width;
  const naturalHeight = image.naturalHeight || image.height;

  if (naturalWidth <= 0 || naturalHeight <= 0) {
    return null;
  }

  const fit = Math.min(canvasWidth / naturalWidth, canvasHeight / naturalHeight);
  const width = naturalWidth * fit;
  const height = naturalHeight * fit;

  return {
    x: (canvasWidth - width) / 2,
    y: (canvasHeight - height) / 2,
    width,
    height,
  };
}

/**
 * Crops an overlay export to the union of both images' displayed bounds, so
 * portrait/landscape media does not get the empty stage margins baked in.
 */
export function getOverlayContentRect(
  images: ComparisonExportImages,
  options: ComparisonExportOptions,
): ExportContentRect {
  const dimensions = getExportDimensions(options.width, options.height, "overlay");
  const rects = [
    containedImageRect(images.imageA, dimensions.width, dimensions.height),
    containedImageRect(images.imageB, dimensions.width, dimensions.height),
  ].filter((rect): rect is ExportContentRect => rect !== null);

  if (rects.length === 0) {
    return { x: 0, y: 0, width: dimensions.width, height: dimensions.height };
  }

  const left = Math.max(0, Math.floor(Math.min(...rects.map((rect) => rect.x)) / 2) * 2);
  const top = Math.max(0, Math.floor(Math.min(...rects.map((rect) => rect.y)) / 2) * 2);
  const right = Math.min(
    dimensions.width,
    Math.ceil(Math.max(...rects.map((rect) => rect.x + rect.width)) / 2) * 2,
  );
  const bottom = Math.min(
    dimensions.height,
    Math.ceil(Math.max(...rects.map((rect) => rect.y + rect.height)) / 2) * 2,
  );
  const width = Math.max(2, right - left);
  const height = Math.max(2, bottom - top);

  if (width >= dimensions.width && height >= dimensions.height) {
    return { x: 0, y: 0, width: dimensions.width, height: dimensions.height };
  }

  return { x: left, y: top, width, height };
}

const cssColorCache = new Map<string, string>();
let cssColorTheme: string | null = null;

function cssColor(name: string) {
  if (typeof window === "undefined") {
    return "transparent";
  }

  const theme = document.documentElement.dataset.theme ?? "";

  if (theme !== cssColorTheme) {
    cssColorCache.clear();
    cssColorTheme = theme;
  }

  const cached = cssColorCache.get(name);

  if (cached !== undefined) {
    return cached;
  }

  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  cssColorCache.set(name, value);
  return value;
}

function palette(background: ExportBackground) {
  const dark = background !== "white";

  return {
    background: cssColor(dark ? "--app-export-black" : "--app-export-white"),
    text: cssColor(dark ? "--app-export-black-text" : "--app-export-white-text"),
    subtle: cssColor(dark ? "--app-export-black-muted" : "--app-export-white-muted"),
    divider: cssColor(dark ? "--app-export-black-divider" : "--app-export-white-divider"),
  };
}

function drawContainedImage(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  box: { x: number; y: number; width: number; height: number },
  transform: TransformState,
  scale: number,
  allowUpscale: boolean,
) {
  const naturalWidth = image.naturalWidth || image.width;
  const naturalHeight = image.naturalHeight || image.height;

  if (naturalWidth <= 0 || naturalHeight <= 0) {
    return;
  }

  const fit = Math.min(box.width / naturalWidth, box.height / naturalHeight);
  const baseScale = allowUpscale ? fit : Math.min(fit, scale);
  const drawWidth = naturalWidth * baseScale;
  const drawHeight = naturalHeight * baseScale;
  const centerX = box.x + box.width / 2 + transform.x * scale;
  const centerY = box.y + box.height / 2 + transform.y * scale;

  context.save();
  context.translate(centerX, centerY);
  context.scale(transform.zoom, transform.zoom);
  context.rotate((transform.rotation * Math.PI) / 180);
  context.scale(transform.flipX ? -1 : 1, transform.flipY ? -1 : 1);
  context.drawImage(image, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
  context.restore();
}

function fitText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (context.measureText(text).width <= maxWidth) {
    return text;
  }

  let value = text;

  while (value.length > 1 && context.measureText(`${value}…`).width > maxWidth) {
    value = value.slice(0, -1);
  }

  return `${value}…`;
}

function drawBadge(
  context: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  scale: number,
) {
  const size = 28 * scale;

  context.save();
  context.fillStyle = cssColor(label === "A" ? "--app-role-a" : "--app-role-b");
  context.beginPath();
  context.roundRect(x, y, size, size, 5 * scale);
  context.fill();
  context.fillStyle = cssColor(
    label === "A" ? "--app-role-a-contrast" : "--app-role-b-contrast",
  );
  context.font = `700 ${14 * scale}px "Microsoft YaHei", Inter, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label, x + size / 2, y + size / 2 + 0.5 * scale);
  context.restore();
}

function drawNameChip(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  scale: number,
  align: "left" | "right",
) {
  const height = 28 * scale;
  const padding = 10 * scale;
  context.save();
  context.font = `500 ${12 * scale}px "Microsoft YaHei", Inter, sans-serif`;
  const label = fitText(context, text, maxWidth - padding * 2);
  const width = Math.min(maxWidth, context.measureText(label).width + padding * 2);
  const left = align === "left" ? x : x - width;

  context.fillStyle = cssColor("--app-overlay");
  context.beginPath();
  context.roundRect(left, y, width, height, 5 * scale);
  context.fill();
  context.fillStyle = cssColor("--app-overlay-text");
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(label, left + padding, y + height / 2);
  context.restore();
}

function drawSideExport(
  context: CanvasRenderingContext2D,
  images: ComparisonExportImages,
  options: ComparisonExportOptions,
  canvasWidth: number,
  canvasHeight: number,
  labelHeight: number,
) {
  const scale = EXPORT_SCALE;
  const colors = palette(options.background);
  const panelWidth = canvasWidth / 2;
  const imageHeight = canvasHeight - labelHeight;
  const badgeSize = 28 * scale;
  const badgeGap = 10 * scale;
  const labelPadding = 18 * scale;

  context.fillStyle = colors.background;
  context.fillRect(0, 0, canvasWidth, canvasHeight);

  context.save();
  context.beginPath();
  context.rect(0, labelHeight, panelWidth, imageHeight);
  context.clip();
  drawContainedImage(
    context,
    images.imageA,
    { x: 0, y: labelHeight, width: panelWidth, height: imageHeight },
    options.transformA,
    scale,
    false,
  );
  context.restore();

  context.fillStyle = colors.divider;
  const dividerWidth = options.dividerWidth * scale;
  context.fillRect(panelWidth - dividerWidth / 2, labelHeight, dividerWidth, imageHeight);

  context.save();
  context.beginPath();
  context.rect(panelWidth, labelHeight, panelWidth, imageHeight);
  context.clip();
  drawContainedImage(
    context,
    images.imageB,
    { x: panelWidth, y: labelHeight, width: panelWidth, height: imageHeight },
    options.transformB,
    scale,
    false,
  );
  context.restore();

  const badgeY = labelHeight > 0 ? (labelHeight - badgeSize) / 2 : 16 * scale;
  const badgeX = labelHeight > 0 ? labelPadding : 16 * scale;

  if (options.showBadges) {
    drawBadge(context, "A", badgeX, badgeY, scale);
    drawBadge(context, "B", panelWidth + badgeX, badgeY, scale);
  }

  if (options.showNames) {
    const reserved = options.showBadges ? badgeSize + badgeGap : 0;

    if (labelHeight > 0) {
      context.fillStyle = colors.text;
      context.font = `600 ${17 * scale}px "Microsoft YaHei", Inter, sans-serif`;
      context.textBaseline = "middle";
      context.textAlign = "center";
      const maxWidth = panelWidth - labelPadding * 2 - reserved;

      context.fillText(
        fitText(context, images.nameA, maxWidth),
        panelWidth / 2,
        labelHeight / 2,
      );
      context.fillText(
        fitText(context, images.nameB, maxWidth),
        panelWidth * 1.5,
        labelHeight / 2,
      );
    } else {
      const nameY = canvasHeight - 12 * scale - 28 * scale;
      const maxWidth = panelWidth - 24 * scale;

      drawNameChip(
        context,
        images.nameA,
        panelWidth - 12 * scale,
        nameY,
        maxWidth,
        scale,
        "right",
      );
      drawNameChip(
        context,
        images.nameB,
        canvasWidth - 12 * scale,
        nameY,
        maxWidth,
        scale,
        "right",
      );
    }
  }
}

function drawOverlayExport(
  context: CanvasRenderingContext2D,
  images: ComparisonExportImages,
  options: ComparisonExportOptions,
  canvasWidth: number,
  canvasHeight: number,
) {
  const scale = EXPORT_SCALE;
  const colors = palette(options.background);
  context.fillStyle = colors.background;
  context.fillRect(0, 0, canvasWidth, canvasHeight);

  drawContainedImage(
    context,
    images.imageA,
    { x: 0, y: 0, width: canvasWidth, height: canvasHeight },
    options.transformA,
    scale,
    true,
  );

  const clipPoints = getOverlayClipPolygon(
    options.width,
    options.height,
    options.position,
    options.angle,
    options.pivot
      ? {
          x: options.pivot.x * options.width,
          y: options.pivot.y * options.height,
        }
      : undefined,
  );

  if (clipPoints.length >= 3) {
    context.save();
    context.beginPath();

    clipPoints.forEach((point, index) => {
      const x = point.x * scale;
      const y = point.y * scale;

      if (index === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    });

    context.closePath();
    context.clip();
  }

  drawContainedImage(
    context,
    images.imageB,
    { x: 0, y: 0, width: canvasWidth, height: canvasHeight },
    options.transformB,
    scale,
    true,
  );
  context.restore();

  const pivot = options.pivot
    ? {
        x: options.pivot.x * options.width,
        y: options.pivot.y * options.height,
      }
    : getDividerPivot(options.width, options.height, options.position, options.angle);
  const normal = getDividerNormal(options.angle);
  const direction = { x: -normal.y, y: normal.x };
  const lineLength = Math.hypot(canvasWidth, canvasHeight) * 1.5;

  context.save();
  context.strokeStyle = colors.divider;
  context.lineWidth = options.dividerWidth * scale;
  context.beginPath();
  context.moveTo(
    pivot.x * scale - direction.x * lineLength,
    pivot.y * scale - direction.y * lineLength,
  );
  context.lineTo(
    pivot.x * scale + direction.x * lineLength,
    pivot.y * scale + direction.y * lineLength,
  );
  context.stroke();
  context.restore();

  const badgeMargin = 16 * scale;
  const badgeSize = 28 * scale;
  const aBottom = options.angle < -45;
  const bBottom = options.angle > 45;
  if (options.showBadges) {
    drawBadge(
      context,
      "A",
      badgeMargin,
      aBottom ? canvasHeight - badgeMargin - badgeSize : badgeMargin,
      scale,
    );
    drawBadge(
      context,
      "B",
      canvasWidth - badgeMargin - badgeSize,
      bBottom ? canvasHeight - badgeMargin - badgeSize : badgeMargin,
      scale,
    );
  }

  if (options.showNames) {
    const nameY = canvasHeight - 12 * scale - 28 * scale;
    const maxWidth = canvasWidth / 2 - 72 * scale;
    drawNameChip(context, images.nameA, 12 * scale, nameY, maxWidth, scale, "left");
    drawNameChip(
      context,
      images.nameB,
      canvasWidth - 12 * scale,
      nameY,
      maxWidth,
      scale,
      "right",
    );
  }
}

export function drawComparison(
  context: CanvasRenderingContext2D,
  images: ComparisonExportImages,
  options: ComparisonExportOptions,
) {
  const topLabels =
    options.layout === "side" && options.showNames && options.namePosition === "top";
  const dimensions = getExportDimensions(
    options.width,
    options.height,
    options.layout,
    images,
    topLabels,
  );

  if (options.layout === "side") {
    drawSideExport(
      context,
      images,
      options,
      dimensions.width,
      dimensions.height,
      dimensions.labelHeight,
    );
    return;
  }

  drawOverlayExport(context, images, options, dimensions.width, dimensions.height);
}

export function createComparisonCanvas(
  images: ComparisonExportImages,
  options: ComparisonExportOptions,
) {
  const topLabels =
    options.layout === "side" && options.showNames && options.namePosition === "top";
  const dimensions = getExportDimensions(
    options.width,
    options.height,
    options.layout,
    images,
    topLabels,
  );
  const canvas = document.createElement("canvas");
  canvas.width = dimensions.width;
  canvas.height = dimensions.height;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas 2D is unavailable");
  }

  drawComparison(context, images, options);
  return canvas;
}

export function canvasToPngBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("PNG export failed"));
      }
    }, "image/png");
  });
}

export function getAnimationMimeType(format: "mp4" | "webm") {
  const candidates =
    format === "mp4"
      ? ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1.42001f", "video/mp4"]
      : ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];

  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? null;
}

type VideoAttemptOptions = {
  durationSeconds: number;
  fps: number;
  mimeType: string;
  scale: number;
  axis: AnimationAxis;
  crop: ExportContentRect;
  onProgress?: (progress: number) => void;
};

async function recordComparisonVideo(
  images: ComparisonExportImages,
  options: ComparisonExportOptions,
  { durationSeconds, fps, mimeType, scale, axis, crop, onProgress }: VideoAttemptOptions,
) {
  const dimensions = getExportDimensions(options.width, options.height, "overlay");
  const sourceCanvas = document.createElement("canvas");
  sourceCanvas.width = dimensions.width;
  sourceCanvas.height = dimensions.height;
  const sourceContext = sourceCanvas.getContext("2d");

  if (!sourceContext) {
    throw new Error("Canvas 2D is unavailable");
  }

  const fullFrame =
    crop.x === 0 &&
    crop.y === 0 &&
    crop.width === dimensions.width &&
    crop.height === dimensions.height;
  const encodeWidth = Math.max(2, Math.round(crop.width * scale));
  const encodeHeight = Math.max(2, Math.round(crop.height * scale));
  const encodeCanvas =
    scale === 1 && fullFrame ? sourceCanvas : document.createElement("canvas");
  encodeCanvas.width = encodeWidth;
  encodeCanvas.height = encodeHeight;
  const encodeContext =
    scale === 1 && fullFrame ? sourceContext : encodeCanvas.getContext("2d");

  if (!encodeContext) {
    throw new Error("Canvas 2D is unavailable");
  }

  const stream = encodeCanvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 10_000_000,
  });
  const chunks: BlobPart[] = [];
  let recorderError: Error | null = null;
  let stopped = false;
  const stoppedPromise = new Promise<void>((resolve) => {
    recorder.onstop = () => {
      stopped = true;
      // Give the final dataavailable event a chance to run first.
      setTimeout(resolve, 50);
    };
  });

  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data);
    }
  };
  recorder.onerror = (event) => {
    const error = (event as Event & { error?: DOMException }).error;
    recorderError = error ?? new Error("Video recording failed");
  };

  recorder.start(250);

  const durationMs = Math.max(1, durationSeconds * 1000);
  const startTime = performance.now();

  try {
    await new Promise<void>((resolve) => {
      function frame(now: number) {
        const elapsed = Math.min(durationMs, now - startTime);
        const progress = elapsed / durationMs;
        const sweep = progress < 0.5 ? progress * 2 : (1 - progress) * 2;

        drawComparison(sourceContext as CanvasRenderingContext2D, images, {
          ...options,
          layout: "overlay",
          position: 50,
          pivot: getAnimationFramePivot(options, axis, sweep),
        });

        if (encodeCanvas !== sourceCanvas) {
          encodeContext!.clearRect(0, 0, encodeWidth, encodeHeight);
          encodeContext!.drawImage(
            sourceCanvas,
            crop.x,
            crop.y,
            crop.width,
            crop.height,
            0,
            0,
            encodeWidth,
            encodeHeight,
          );
        }

        onProgress?.(progress);

        if (elapsed < durationMs) {
          requestAnimationFrame(frame);
        } else {
          resolve();
        }
      }

      requestAnimationFrame(frame);
    });

    // Let the last drawn frame reach the capture stream before stopping.
    await new Promise<void>((resolve) => setTimeout(resolve, 150));

    try {
      recorder.requestData();
    } catch {
      // Some MP4 implementations reject requestData right before stop.
    }

    await new Promise<void>((resolve) => setTimeout(resolve, 80));

    if (recorder.state !== "inactive") {
      recorder.stop();
    }

    await Promise.race([
      stoppedPromise,
      new Promise<void>((resolve) => setTimeout(resolve, 4000)),
    ]);

    if (recorderError) {
      throw recorderError;
    }

    if (!stopped && chunks.length === 0) {
      throw new Error("Video recording produced no data");
    }

    if (chunks.length === 0) {
      throw new Error("Video recording produced no data");
    }

    return new Blob(chunks, { type: mimeType.split(";")[0] });
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}

export async function createComparisonVideo(
  images: ComparisonExportImages,
  options: ComparisonExportOptions,
  {
    durationSeconds = 4,
    fps = 30,
    format = "webm",
    axis = "horizontal",
    onProgress,
  }: {
    durationSeconds?: number;
    fps?: number;
    format?: "mp4" | "webm";
    axis?: AnimationAxis;
    onProgress?: (progress: number) => void;
  } = {},
) {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Video recording is unavailable");
  }

  const mimeType = getAnimationMimeType(format);

  if (!mimeType) {
    throw new Error(`${format.toUpperCase()} recording is unavailable`);
  }

  const crop = getOverlayContentRect(images, options);
  const retryScale = Math.min(0.65, 1920 / crop.width, 1080 / crop.height);
  const scales = [1, retryScale].filter(
    (scale, index, values) => scale > 0 && scale <= 1 && values.indexOf(scale) === index,
  );
  let lastError: unknown = null;

  for (const scale of scales) {
    onProgress?.(0);

    try {
      return await recordComparisonVideo(images, options, {
        durationSeconds,
        fps,
        mimeType,
        scale,
        axis,
        crop,
        onProgress,
      });
    } catch (error) {
      lastError = error;
    }
  }

  if (lastError instanceof Error && lastError.message.includes("produced no data")) {
    throw new Error("Video recording produced no data after retry");
  }

  throw lastError instanceof Error ? lastError : new Error("Video recording failed");
}

export async function createComparisonGif(
  images: ComparisonExportImages,
  options: ComparisonExportOptions,
  {
    durationSeconds = 4,
    fps = 12,
    axis = "horizontal",
    onProgress,
  }: {
    durationSeconds?: number;
    fps?: number;
    axis?: AnimationAxis;
    onProgress?: (progress: number) => void;
  } = {},
) {
  const crop = getOverlayContentRect(images, options);
  const scale = Math.min(1, 1000 / crop.width);
  const width = Math.max(1, Math.round(crop.width * scale));
  const height = Math.max(1, Math.round(crop.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error("Canvas 2D is unavailable");
  }

  context.scale(scale, scale);
  context.translate(-crop.x, -crop.y);

  const gif = GIFEncoder();
  const totalFrames = Math.max(2, Math.round(durationSeconds * fps));

  /*
   * Quantizing every frame with PNN is the most expensive GIF step. Both images
   * share one global palette sampled from a 50/50 split, so later frames only
   * need palette mapping and LZW encoding.
   */
  drawComparison(context, images, {
    ...options,
    layout: "overlay",
    position: 50,
    pivot: getAnimationFramePivot(options, axis, 0.5),
  });
  const paletteSample = context.getImageData(0, 0, width, height);
  const palette = quantize(paletteSample.data, 256);
  const frameDelay = Math.round(1000 / fps);
  onProgress?.(0.02);

  for (let index = 0; index < totalFrames; index += 1) {
    const progress = index / totalFrames;
    const sweep = progress < 0.5 ? progress * 2 : (1 - progress) * 2;

    drawComparison(context, images, {
      ...options,
      layout: "overlay",
      position: 50,
      pivot: getAnimationFramePivot(options, axis, sweep),
    });

    const frame = context.getImageData(0, 0, width, height);
    const indexed = applyPalette(frame.data, palette);

    gif.writeFrame(
      indexed,
      width,
      height,
      index === 0 ? { palette, delay: frameDelay, repeat: 0 } : { delay: frameDelay },
    );
    onProgress?.((index + 1) / totalFrames);

    if (index % 2 === 0) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }

  gif.finish();

  const bytes = new Uint8Array(gif.bytes().length);
  bytes.set(gif.bytes());

  return new Blob([bytes.buffer], { type: "image/gif" });
}

function sanitizeFilePart(value: string) {
  return value
    .replace(/\.[^.]+$/, "")
    .replace(/[<>:"/\\|?*]/g, "-")
    .split("")
    .filter((character) => character.charCodeAt(0) >= 32)
    .join("")
    .replace(/\s+/g, "-")
    .slice(0, 60);
}

export function getAnimationFramePivot(
  options: ComparisonExportOptions,
  axis: AnimationAxis,
  sweep: number,
): { x: number; y: number } {
  return axis === "vertical"
    ? { x: options.pivot?.x ?? 0.5, y: sweep }
    : { x: sweep, y: options.pivot?.y ?? 0.5 };
}

type ExportNames = Pick<ComparisonExportImages, "nameA" | "nameB">;

export function getDefaultExportName(
  images: ExportNames,
  layout: ExportLayout,
  extension: ExportKind,
) {
  const suffix = layout === "side" ? "side" : "overlay";
  return `${sanitizeFilePart(images.nameA)}-vs-${sanitizeFilePart(images.nameB)}-${suffix}.${extension}`;
}

function sanitizeCustomFilePart(value: string, extension: string) {
  const withoutExtension = value
    .trim()
    .replace(new RegExp(`\\.${extension}$`, "i"), "")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[. ]+$/, "")
    .slice(0, 80)
    .replace(/[. ]+$/, "");

  return withoutExtension;
}

export function getExportFileName(
  images: ExportNames,
  layout: ExportLayout,
  extension: ExportKind,
  customName?: string,
) {
  const custom = customName ? sanitizeCustomFilePart(customName, extension) : "";

  return custom
    ? `${custom}.${extension}`
    : getDefaultExportName(images, layout, extension);
}

const EXPORT_FILTERS = {
  png: [{ name: "PNG 图片", extensions: ["png"] }],
  gif: [{ name: "GIF 动画", extensions: ["gif"] }],
  mp4: [{ name: "MP4 视频", extensions: ["mp4"] }],
  webm: [{ name: "WebM 视频", extensions: ["webm"] }],
} as const;

function getExportFilters(kind: ExportKind) {
  return EXPORT_FILTERS[kind].map((filter) => ({
    name: filter.name,
    extensions: [...filter.extensions],
  }));
}

/**
 * Asks for the destination before any pixels are rendered.
 * Returns `null` when the user cancels, a path in Electron, or `undefined`
 * when the environment has no native path picker (browser download fallback).
 */
export async function chooseExportPath(
  defaultName: string,
  kind: ExportKind,
): Promise<string | null | undefined> {
  if (!window.electronAPI?.export?.choosePath) {
    return undefined;
  }

  return window.electronAPI.export.choosePath({
    defaultName,
    filters: getExportFilters(kind),
  });
}

export async function writeExportBlobToPath(filePath: string, blob: Blob) {
  if (!window.electronAPI?.export?.writeFile) {
    return null;
  }

  const data = new Uint8Array(await blob.arrayBuffer());

  return window.electronAPI.export.writeFile({ filePath, data });
}

export async function saveExportBlob(blob: Blob, defaultName: string, kind: ExportKind) {
  if (window.electronAPI?.export?.choosePath) {
    const filePath = await chooseExportPath(defaultName, kind);

    if (!filePath) {
      return null;
    }

    return writeExportBlobToPath(filePath, blob);
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = defaultName;
  anchor.click();
  URL.revokeObjectURL(url);
  return defaultName;
}
