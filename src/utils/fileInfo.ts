export type ImageOrientation = "landscape" | "portrait" | "square";

const COMMON_ASPECT_RATIOS: ReadonlyArray<readonly [number, number]> = [
  [1, 1],
  [4, 3],
  [3, 2],
  [16, 9],
  [16, 10],
  [21, 9],
  [5, 4],
  [3, 1],
  [9, 16],
  [3, 4],
  [2, 3],
  [9, 21],
  [10, 16],
  [4, 5],
  [1, 3],
];

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatSignedFileSize(bytes: number): string {
  if (!Number.isFinite(bytes)) return "—";
  if (bytes === 0) return "0 B";

  return `${bytes > 0 ? "+" : "−"}${formatFileSize(Math.abs(bytes))}`;
}

export function getImageFormat(name: string): string {
  const extension = name.split(".").pop();
  if (!extension || extension === name) return "—";
  return extension.toUpperCase();
}

export function splitImageFileName(name: string) {
  const extensionStart = name.lastIndexOf(".");

  if (extensionStart <= 0 || extensionStart === name.length - 1) {
    return { stem: name, extension: "" };
  }

  return {
    stem: name.slice(0, extensionStart),
    extension: name.slice(extensionStart),
  };
}

export function replaceImageFileStem(name: string, stem: string) {
  return `${stem}${splitImageFileName(name).extension}`;
}

export function isInvalidImageName(name: string) {
  return !name.trim() || /[<>:"/\\|?*\u0000-\u001f]/.test(name);
}

export function getAspectRatio(width: number, height: number): string {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return "—";
  }

  const ratio = width / height;
  let best: readonly [number, number] | null = null;
  let bestDifference = Number.POSITIVE_INFINITY;

  for (const candidate of COMMON_ASPECT_RATIOS) {
    const target = candidate[0] / candidate[1];
    const difference = Math.abs(ratio - target) / target;

    if (difference < bestDifference) {
      best = candidate;
      bestDifference = difference;
    }
  }

  if (best && bestDifference <= 0.02) {
    return `${best[0]}:${best[1]}`;
  }

  return `${ratio.toFixed(2)}:1`;
}

export function getImageOrientation(
  width: number,
  height: number,
): ImageOrientation | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return null;
  }

  if (width === height) {
    return "square";
  }

  return width > height ? "landscape" : "portrait";
}

export function getMegapixels(width: number, height: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return 0;
  }

  return (width * height) / 1_000_000;
}

export function formatMegapixels(width: number, height: number): string {
  const megapixels = getMegapixels(width, height);

  if (megapixels <= 0) {
    return "—";
  }

  if (megapixels < 0.1) {
    return `${Math.round(width * height)} px`;
  }

  return `${megapixels >= 10 ? megapixels.toFixed(1) : megapixels.toFixed(2)} MP`;
}

/**
 * Rough RGBA decode footprint. Browser/decoder overhead is not included, so
 * this is intentionally presented as an estimate in the UI.
 */
export function estimateDecodedBytes(width: number, height: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return 0;
  }

  return width * height * 4;
}

export function formatModifiedTime(
  timestamp: number | undefined,
  language: "zh" | "en",
): string {
  if (!timestamp || !Number.isFinite(timestamp)) {
    return "—";
  }

  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function getFolderPath(path: string | undefined): string {
  if (!path) {
    return "—";
  }

  const normalized = path.replace(/[\\/]+$/, "");
  const separatorIndex = Math.max(
    normalized.lastIndexOf("/"),
    normalized.lastIndexOf("\\"),
  );

  if (separatorIndex <= 0) {
    return normalized || "—";
  }

  return normalized.slice(0, separatorIndex);
}
