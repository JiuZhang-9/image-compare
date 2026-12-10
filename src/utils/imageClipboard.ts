import type { LocalImage } from "@/types";

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image could not be loaded"));
    image.src = url;
  });
}

async function imageUrlToPngBytes(url: string) {
  const image = await loadImage(url);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, image.naturalWidth || image.width);
  canvas.height = Math.max(1, image.naturalHeight || image.height);
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas 2D is unavailable");
  }

  context.drawImage(image, 0, 0);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) {
        resolve(result);
      } else {
        reject(new Error("Image could not be converted"));
      }
    }, "image/png");
  });

  return new Uint8Array(await blob.arrayBuffer());
}

export async function copyImageToClipboard(image: LocalImage) {
  const api = window.electronAPI;

  if (api && image.path) {
    const copied = await api.files.copyImage(image.path);

    if (copied) {
      return;
    }
  }

  const bytes = await imageUrlToPngBytes(image.url);

  if (api) {
    const copied = await api.clipboard.writeImage(bytes);

    if (copied) {
      return;
    }

    throw new Error("Image clipboard is unavailable");
  }

  if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "image/png" });
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return;
  }

  throw new Error("Image clipboard is unavailable");
}

export async function copyTextToClipboard(text: string) {
  const api = window.electronAPI;

  if (api) {
    const copied = await api.clipboard.writeText(text);

    if (copied) {
      return;
    }
  }

  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  throw new Error("Text clipboard is unavailable");
}

export async function openLocalPath(path: string) {
  const api = window.electronAPI;
  return api ? api.files.openPath(path) : false;
}

export async function showLocalPathInFolder(path: string) {
  const api = window.electronAPI;
  return api ? api.files.showInFolder(path) : false;
}
