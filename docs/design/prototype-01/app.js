const embeddedSources = window.EMBEDDED_IMAGES || {};

const initialImages = [
  {
    id: "a",
    name: "pier-golden@2x.jpg",
    src: embeddedSources.a || "assets/pier-golden-1200.jpg",
    thumb: "assets/thumb-pier.jpg",
    width: 1200,
    height: 750,
    size: 204993,
    format: "JPEG",
  },
  {
    id: "b",
    name: "pier-golden-v2@2x.jpg",
    src: embeddedSources.b || "assets/pier-golden-v2-1200.jpg",
    thumb: "assets/thumb-pier-v2.jpg",
    width: 1200,
    height: 750,
    size: 219504,
    format: "JPEG",
  },
  {
    id: "starry",
    name: "starry-sky.jpg",
    src: embeddedSources.starry || "assets/starry-sky.jpg",
    thumb: "assets/thumb-starry.jpg",
    width: 1200,
    height: 750,
    size: 219933,
    format: "JPEG",
  },
  {
    id: "beach",
    name: "beach-hut.jpg",
    src: embeddedSources.beach || "assets/beach-hut.jpg",
    thumb: "assets/thumb-beach.jpg",
    width: 1200,
    height: 750,
    size: 51119,
    format: "JPEG",
  },
  {
    id: "lake",
    name: "lake-view.jpg",
    src: embeddedSources.lake || "assets/lake-view.jpg",
    thumb: "assets/thumb-lake.jpg",
    width: 1200,
    height: 750,
    size: 67204,
    format: "JPEG",
  },
  {
    id: "waterfall",
    name: "waterfall.jpg",
    src: embeddedSources.waterfall || "assets/waterfall.jpg",
    thumb: "assets/thumb-waterfall.jpg",
    width: 1200,
    height: 750,
    size: 154171,
    format: "JPEG",
  },
  {
    id: "railway",
    name: "railway.jpg",
    src: embeddedSources.railway || "assets/railway.jpg",
    thumb: "assets/thumb-railway.jpg",
    width: 1200,
    height: 750,
    size: 211901,
    format: "JPEG",
  },
];

const images = [...initialImages];
const state = {
  mode: "compare",
  aId: "a",
  bId: "b",
  selectedId: "b",
  split: 50,
  zoom: 100,
  panX: 0,
  panY: 0,
};

const STORAGE_KEY = "comparison-desk-prototype-v1";
const root = document.documentElement;
const canvas = document.getElementById("canvas");
const baseImage = document.getElementById("base-image");
const aImage = document.getElementById("a-image");
const dividerHandle = document.getElementById("divider-handle");
const filmstrip = document.getElementById("filmstrip");
const multiGrid = document.getElementById("multi-grid");
const inspector = document.getElementById("inspector");
const statusbar = document.getElementById("statusbar");
const setCount = document.getElementById("set-count");
const importButton = document.getElementById("import-button");
const exportButton = document.getElementById("export-button");
const fileInput = document.getElementById("file-input");
const resetButton = document.getElementById("reset-split");
const themeToggle = document.getElementById("theme-toggle");
const helpButton = document.getElementById("help-button");
const shortcutsDialog = document.getElementById("shortcuts-dialog");
const closeHelpButton = document.getElementById("close-help");
const viewButtons = Array.from(
  document.querySelectorAll(".view-modes button[data-mode]"),
);

let hintTimer = 0;
let saveTimer = 0;
let peeking = false;

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

function getImage(id) {
  return images.find((image) => image.id === id);
}

function dimensions(image) {
  if (!image || !image.width || !image.height) return "—";
  return `${image.width} × ${image.height}`;
}

function formatSize(bytes) {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function totalSize() {
  return images.reduce((total, image) => total + image.size, 0);
}

function isEditable(target) {
  return (
    target instanceof HTMLElement &&
    Boolean(target.closest('input, textarea, select, [contenteditable="true"]'))
  );
}

function isButtonLike(target) {
  return (
    target instanceof HTMLElement &&
    Boolean(target.closest("button, a, input, textarea, select"))
  );
}

function pairRow(role, image) {
  return `
    <div class="pair-row">
      <span class="pair-role is-${role.toLowerCase()}">${role}</span>
      <span class="pair-name" title="${escapeHtml(image.name)}">${escapeHtml(image.name)}</span>
    </div>
  `;
}

function metaRow(label, value) {
  return `<div class="meta-row"><dt>${label}</dt><dd>${value}</dd></div>`;
}

function showHint(message) {
  const mid = statusbar.querySelector(".status-mid");
  if (!mid) return;
  mid.textContent = message;
  window.clearTimeout(hintTimer);
  hintTimer = window.setTimeout(renderStatus, 1800);
}

function scheduleSave() {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(saveSession, 150);
}

function saveSession() {
  try {
    const payload = {
      mode: state.mode,
      aId: state.aId,
      bId: state.bId,
      selectedId: state.selectedId,
      split: state.split,
      zoom: state.zoom,
      panX: state.panX,
      panY: state.panY,
      theme: root.dataset.theme,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // localStorage may be unavailable on some file:// contexts.
  }
}

function restoreSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== "object") return;

    const imageIds = new Set(images.map((image) => image.id));

    if (["single", "compare", "multi"].includes(saved.mode)) {
      state.mode = saved.mode;
    }
    if (imageIds.has(saved.aId)) state.aId = saved.aId;
    if (imageIds.has(saved.bId)) state.bId = saved.bId;
    if (imageIds.has(saved.selectedId)) state.selectedId = saved.selectedId;
    if (Number.isFinite(saved.split)) {
      state.split = Math.min(98, Math.max(2, saved.split));
    }
    if (Number.isFinite(saved.zoom)) {
      state.zoom = Math.min(400, Math.max(20, saved.zoom));
    }
    if (Number.isFinite(saved.panX)) state.panX = saved.panX;
    if (Number.isFinite(saved.panY)) state.panY = saved.panY;

    if (saved.theme === "light" || saved.theme === "dark") {
      root.dataset.theme = saved.theme;
      themeToggle.setAttribute(
        "aria-label",
        saved.theme === "dark" ? "切换到浅色主题" : "切换到深色主题",
      );
    }
  } catch {
    // Ignore malformed or unavailable saved state.
  }
}

function applyViewTransform() {
  const transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom / 100})`;
  baseImage.style.transform = transform;
  aImage.style.transform = transform;

  const zoomValue = document.getElementById("zoom-value");
  if (zoomValue) {
    zoomValue.textContent = `${Math.round(state.zoom)}%`;
  }

  const statusZoom = document.getElementById("status-zoom");
  if (statusZoom) {
    statusZoom.textContent =
      state.mode === "multi" ? "网格" : `${Math.round(state.zoom)}%`;
  }

  scheduleSave();
}

function setSplitVisual(percent) {
  state.split = Math.min(98, Math.max(2, percent));
  canvas.style.setProperty("--split", `${state.split}%`);
  dividerHandle.setAttribute("aria-valuenow", String(Math.round(state.split)));

  const splitValue = document.getElementById("split-value");
  if (splitValue) {
    splitValue.textContent = `${Math.round(state.split)}%`;
  }
}

function setSplit(percent) {
  setSplitVisual(percent);
  scheduleSave();
}

function resetView() {
  state.split = 50;
  state.zoom = 100;
  state.panX = 0;
  state.panY = 0;
  render();
}

function setMode(mode) {
  if (!["single", "compare", "multi"].includes(mode)) return;

  if (mode === "compare") {
    if (state.selectedId !== state.aId) {
      state.bId = state.selectedId;
    }
    state.selectedId = state.bId;
  } else {
    state.selectedId = state.bId;
  }

  state.mode = mode;
  state.zoom = 100;
  state.panX = 0;
  state.panY = 0;
  render();
}

function toggleTheme() {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  themeToggle.setAttribute(
    "aria-label",
    next === "dark" ? "切换到浅色主题" : "切换到深色主题",
  );
  scheduleSave();
}

function renderFilmstrip() {
  filmstrip.innerHTML = images
    .map((image) => {
      const role =
        state.mode === "compare"
          ? image.id === state.aId
            ? "A"
            : image.id === state.bId
              ? "B"
              : null
          : null;
      const selected =
        state.mode === "compare" ? image.id === state.bId : image.id === state.selectedId;

      return `
        <button
          type="button"
          class="thumb${selected ? " is-selected" : ""}"
          data-id="${escapeHtml(image.id)}"
          aria-pressed="${selected}"
          title="${escapeHtml(image.name)} · ${dimensions(image)} · ${formatSize(image.size)}"
        >
          <span class="thumb-image">
            <img src="${escapeHtml(image.thumb)}" alt="" />
            ${role ? `<span class="thumb-role is-${role.toLowerCase()}">${role}</span>` : ""}
          </span>
          <span class="thumb-name">${escapeHtml(image.name)}</span>
        </button>
      `;
    })
    .join("");
}

function renderMulti() {
  multiGrid.innerHTML = images
    .map(
      (image) => `
        <button
          type="button"
          class="multi-item${image.id === state.selectedId ? " is-selected" : ""}"
          data-id="${escapeHtml(image.id)}"
          title="${escapeHtml(image.name)}"
        >
          <img src="${escapeHtml(image.src)}" alt="" />
          <span class="multi-name">${escapeHtml(image.name)}</span>
        </button>
      `,
    )
    .join("");
}

function renderCanvas() {
  const a = getImage(state.aId);
  const b = getImage(state.bId);
  const selected = getImage(state.selectedId);

  if (state.mode === "compare" && a && b) {
    baseImage.src = b.src;
    baseImage.alt = `B：${b.name}`;
    aImage.src = a.src;
    aImage.alt = `A：${a.name}`;
    setSplitVisual(state.split);
  } else if (selected) {
    baseImage.src = selected.src;
    baseImage.alt = selected.name;
  }

  if (state.mode === "multi") {
    renderMulti();
  }

  applyViewTransform();
}

function renderInspector() {
  const a = getImage(state.aId);
  const b = getImage(state.bId);
  const selected = getImage(state.selectedId);

  if (state.mode === "compare" && a && b) {
    inspector.innerHTML = `
      <div class="inspector-head"><h2>A / B 对比</h2></div>
      <section class="inspector-section">
        ${pairRow("A", a)}
        ${pairRow("B", b)}
      </section>
      <section class="inspector-section">
        <h3>文件</h3>
        <dl class="meta-list">
          ${metaRow("尺寸", dimensions(b))}
          ${metaRow("格式", b.format)}
          ${metaRow("大小", `${formatSize(a.size)} / ${formatSize(b.size)}`)}
          ${metaRow("色彩空间", "sRGB")}
          ${metaRow("位深", "8-bit")}
        </dl>
      </section>
      <section class="inspector-section">
        <h3>对比</h3>
        <div class="setting-row"><span>同步缩放</span><span>开</span></div>
        <div class="setting-row"><span>显示差异</span><span>关</span></div>
        <div class="setting-row"><span>分隔位置</span><span id="split-value">${Math.round(state.split)}%</span></div>
        <div class="setting-row"><span>当前视图</span><span>叠加对比</span></div>
      </section>
      <section class="inspector-section">
        <h3>其他</h3>
        <div class="setting-row"><span>缩放</span><span id="zoom-value">${Math.round(state.zoom)}%</span></div>
        <div class="setting-row"><span>图集大小</span><span>${formatSize(totalSize())}</span></div>
        <div class="setting-row"><span>图片数量</span><span>${images.length} 张</span></div>
      </section>
      <p class="inspector-note">点击缩略图设为 B；Shift + 点击设为 A；拖动分隔条或按 ← / → 调整；按住空格看 B；滚轮缩放。</p>
    `;
    return;
  }

  if (!selected) {
    inspector.innerHTML = "";
    return;
  }

  const title = state.mode === "multi" ? "图片集" : "图片";
  const note =
    state.mode === "multi"
      ? "点击任意图片进入单图；底部缩略图可切换当前图片。"
      : "点击底部缩略图切换图片；滚轮缩放，拖动画布平移。";
  const zoomRow =
    state.mode === "multi"
      ? '<div class="setting-row"><span>布局</span><span>3 列</span></div>'
      : `<div class="setting-row"><span>缩放</span><span id="zoom-value">${Math.round(state.zoom)}%</span></div>`;

  inspector.innerHTML = `
    <div class="inspector-head"><h2>${title}</h2></div>
    <section class="inspector-section">
      <div class="pair-row">
        <span class="pair-name" title="${escapeHtml(selected.name)}">${escapeHtml(selected.name)}</span>
      </div>
    </section>
    <section class="inspector-section">
      <h3>文件</h3>
      <dl class="meta-list">
        ${metaRow("尺寸", dimensions(selected))}
        ${metaRow("格式", selected.format)}
        ${metaRow("大小", formatSize(selected.size))}
        ${metaRow("色彩空间", "sRGB")}
        ${metaRow("位深", "8-bit")}
      </dl>
    </section>
    <section class="inspector-section">
      <h3>其他</h3>
      <div class="setting-row"><span>当前视图</span><span>${state.mode === "multi" ? "多图网格" : "单图"}</span></div>
      ${zoomRow}
      <div class="setting-row"><span>图集大小</span><span>${formatSize(totalSize())}</span></div>
      <div class="setting-row"><span>图片数量</span><span>${images.length} 张</span></div>
    </section>
    <p class="inspector-note">${note}</p>
  `;
}

function renderStatus() {
  const b = getImage(state.bId);
  const selected = getImage(state.selectedId);
  const mid =
    state.mode === "compare"
      ? "A/B 对比 · 同步开启"
      : state.mode === "single"
        ? "单图查看"
        : "多图网格";
  const rightDims = state.mode === "compare" ? dimensions(b) : dimensions(selected);
  const zoomText = state.mode === "multi" ? "网格" : `${Math.round(state.zoom)}%`;

  statusbar.innerHTML = `
    <span>${images.length} 张 · ${formatSize(totalSize())}</span>
    <span class="status-mid">${mid}</span>
    <span class="status-right">
      <span id="status-zoom">${zoomText}</span>
      <span>${rightDims}</span>
    </span>
  `;
}

function render() {
  setCount.textContent = `${images.length} 张`;

  viewButtons.forEach((button) => {
    const active = button.dataset.mode === state.mode;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  resetButton.disabled = state.mode === "multi";
  exportButton.disabled = state.mode !== "compare";

  canvas.classList.toggle("is-compare", state.mode === "compare");
  canvas.classList.toggle("is-single", state.mode === "single");
  canvas.classList.toggle("is-multi", state.mode === "multi");
  canvas.classList.remove("is-peek-b");
  peeking = false;

  renderCanvas();
  renderFilmstrip();
  renderInspector();
  renderStatus();
  scheduleSave();
}

function startDividerDrag(event) {
  if (state.mode !== "compare") return;

  event.preventDefault();
  event.stopPropagation();
  dividerHandle.focus({ preventScroll: true });

  const onMove = (moveEvent) => {
    const rect = canvas.getBoundingClientRect();
    const percent = ((moveEvent.clientX - rect.left) / rect.width) * 100;
    setSplit(percent);
  };

  const stop = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", stop);
    window.removeEventListener("pointercancel", stop);
    scheduleSave();
  };

  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", stop);
  window.addEventListener("pointercancel", stop);
}

function startPan(event) {
  if (state.mode === "multi") return;
  if (event.button !== 0) return;
  if (event.target instanceof Element && event.target.closest(".divider-handle")) {
    return;
  }

  event.preventDefault();

  const start = {
    x: event.clientX,
    y: event.clientY,
    panX: state.panX,
    panY: state.panY,
  };

  canvas.classList.add("is-panning");

  const onMove = (moveEvent) => {
    state.panX = start.panX + (moveEvent.clientX - start.x);
    state.panY = start.panY + (moveEvent.clientY - start.y);
    applyViewTransform();
  };

  const stop = () => {
    canvas.classList.remove("is-panning");
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", stop);
    window.removeEventListener("pointercancel", stop);
    scheduleSave();
  };

  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", stop);
  window.addEventListener("pointercancel", stop);
}

function drawExportLabel(ctx, text, x, y, canvasWidth, alignRight) {
  const size = Math.max(28, Math.round(canvasWidth / 34));
  const padding = Math.round(size * 0.45);
  ctx.font = `600 ${size}px Inter, "Segoe UI", "Microsoft YaHei", sans-serif`;
  const width = ctx.measureText(text).width + padding * 2;
  const height = size + padding * 2;
  const left = alignRight ? x - width : x;

  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  if (typeof ctx.roundRect === "function") {
    ctx.beginPath();
    ctx.roundRect(left, y, width, height, size * 0.18);
    ctx.fill();
  } else {
    ctx.fillRect(left, y, width, height);
  }

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, left + width / 2, y + height / 2);
}

function exportComparison() {
  if (state.mode !== "compare") return;

  if (!baseImage.complete || !aImage.complete) {
    showHint("图片尚未加载");
    return;
  }

  const width = baseImage.naturalWidth || 2400;
  const height = baseImage.naturalHeight || 1500;
  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = width;
  exportCanvas.height = height;

  const ctx = exportCanvas.getContext("2d");
  if (!ctx) return;

  ctx.drawImage(baseImage, 0, 0, width, height);

  const splitX = width * (state.split / 100);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, splitX, height);
  ctx.clip();
  ctx.drawImage(aImage, 0, 0, width, height);
  ctx.restore();

  const lineWidth = Math.max(2, Math.round(width / 1200));
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.fillRect(splitX - lineWidth / 2, 0, lineWidth, height);

  const padding = Math.round(width / 100);
  drawExportLabel(ctx, "A", padding, padding, width);
  drawExportLabel(ctx, "B", width - padding, padding, width, true);

  exportCanvas.toBlob((blob) => {
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `coastline-set-03-split-${Math.round(state.split)}.png`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showHint("已导出对比图");
  }, "image/png");
}

const DB_NAME = "comparison-desk-prototype";
const DB_VERSION = 1;
const DB_STORE = "imported-images";

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function storeImportedImage(image, file) {
  try {
    const db = await openDatabase();

    await new Promise((resolve, reject) => {
      const transaction = db.transaction(DB_STORE, "readwrite");
      transaction.objectStore(DB_STORE).put({
        id: image.id,
        name: image.name,
        blob: file,
        width: image.width,
        height: image.height,
        size: image.size,
        format: image.format,
      });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });

    db.close();
  } catch {
    // Persisting imported images is best-effort.
  }
}

async function loadImportedImages() {
  try {
    const db = await openDatabase();
    const records = await new Promise((resolve, reject) => {
      const transaction = db.transaction(DB_STORE, "readonly");
      const request = transaction.objectStore(DB_STORE).getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();

    for (const record of records) {
      if (!record || !record.blob) continue;
      if (images.some((image) => image.id === record.id)) continue;

      const url = URL.createObjectURL(record.blob);
      images.push({
        id: record.id,
        name: record.name,
        src: url,
        thumb: url,
        width: record.width,
        height: record.height,
        size: record.size,
        format: record.format,
      });
    }
  } catch {
    // IndexedDB may be unavailable; continue with built-in images only.
  }
}

async function addFiles(fileList) {
  const files = Array.from(fileList).filter((file) => file.type.startsWith("image/"));
  if (files.length === 0) return;

  let lastId = null;

  for (const file of files) {
    const url = URL.createObjectURL(file);
    const probe = new Image();

    await new Promise((resolve) => {
      probe.onload = resolve;
      probe.onerror = resolve;
      probe.src = url;
    });

    if (!probe.naturalWidth || !probe.naturalHeight) {
      URL.revokeObjectURL(url);
      continue;
    }

    const image = {
      id: `import-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      src: url,
      thumb: url,
      width: probe.naturalWidth,
      height: probe.naturalHeight,
      size: file.size,
      format: (file.type.split("/")[1] || "IMG").toUpperCase(),
    };

    images.push(image);
    lastId = image.id;
    await storeImportedImage(image, file);
  }

  if (lastId) {
    state.bId = lastId;
    state.selectedId = lastId;
    state.zoom = 100;
    state.panX = 0;
    state.panY = 0;
    if (state.mode !== "compare") state.mode = "single";
    render();
    showHint("已导入图片");
  } else {
    showHint("没有可导入的图片");
  }

  fileInput.value = "";
}

function stopPeek() {
  peeking = false;
  canvas.classList.remove("is-peek-b");
}

viewButtons.forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

filmstrip.addEventListener("click", (event) => {
  const button = event.target.closest(".thumb");
  if (!button) return;

  const id = button.dataset.id;
  if (!id) return;

  if (state.mode === "compare") {
    if (event.shiftKey) {
      if (id === state.bId) {
        const previousA = state.aId;
        state.aId = state.bId;
        state.bId = previousA;
      } else {
        state.aId = id;
      }
    } else if (id !== state.aId) {
      state.bId = id;
    } else {
      showHint("A 是参照图；Shift + 点击缩略图可替换 A");
      return;
    }
    state.selectedId = state.bId;
  } else {
    state.selectedId = id;
  }

  state.zoom = 100;
  state.panX = 0;
  state.panY = 0;
  render();
});

multiGrid.addEventListener("click", (event) => {
  const button = event.target.closest(".multi-item");
  if (!button) return;

  state.selectedId = button.dataset.id;
  state.mode = "single";
  state.zoom = 100;
  state.panX = 0;
  state.panY = 0;
  render();
});

resetButton.addEventListener("click", resetView);

dividerHandle.addEventListener("pointerdown", startDividerDrag);

canvas.addEventListener("pointerdown", startPan);

canvas.addEventListener(
  "wheel",
  (event) => {
    if (state.mode === "multi") return;
    if (event.target instanceof Element && event.target.closest(".divider-handle")) {
      return;
    }

    event.preventDefault();

    const rect = canvas.getBoundingClientRect();
    const cx = event.clientX - rect.left - rect.width / 2;
    const cy = event.clientY - rect.top - rect.height / 2;
    const oldZoom = state.zoom;
    const nextZoom = Math.min(400, Math.max(20, oldZoom + (event.deltaY < 0 ? 10 : -10)));

    if (nextZoom === oldZoom) return;

    const ratio = nextZoom / oldZoom;
    state.panX = cx - (cx - state.panX) * ratio;
    state.panY = cy - (cy - state.panY) * ratio;
    state.zoom = nextZoom;
    applyViewTransform();
  },
  { passive: false },
);

themeToggle.addEventListener("click", toggleTheme);

exportButton.addEventListener("click", exportComparison);

helpButton.addEventListener("click", () => shortcutsDialog.showModal());
closeHelpButton.addEventListener("click", () => shortcutsDialog.close());
shortcutsDialog.addEventListener("click", (event) => {
  if (event.target === shortcutsDialog) {
    shortcutsDialog.close();
  }
});

importButton.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", () => {
  if (fileInput.files) addFiles(fileInput.files);
});

window.addEventListener("keydown", (event) => {
  if (shortcutsDialog.open) return;
  if (isEditable(event.target)) return;

  if (event.key === " " || event.code === "Space") {
    if (state.mode === "compare" && !isButtonLike(event.target)) {
      event.preventDefault();
      if (!peeking) {
        peeking = true;
        canvas.classList.add("is-peek-b");
      }
    }
    return;
  }

  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    if (state.mode !== "compare") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const step = event.shiftKey ? 10 : 2;
    setSplit(state.split + direction * step);
    return;
  }

  if (event.key === "1") {
    event.preventDefault();
    setMode("single");
    return;
  }

  if (event.key === "2") {
    event.preventDefault();
    setMode("compare");
    return;
  }

  if (event.key === "3") {
    event.preventDefault();
    setMode("multi");
    return;
  }

  if (event.key === "0") {
    event.preventDefault();
    resetView();
    return;
  }

  if (event.key.toLowerCase() === "t") {
    event.preventDefault();
    toggleTheme();
    return;
  }

  if (event.key === "?") {
    event.preventDefault();
    shortcutsDialog.showModal();
  }
});

window.addEventListener("keyup", (event) => {
  if (event.key === " " || event.code === "Space") {
    stopPeek();
  }
});

window.addEventListener("blur", stopPeek);

async function init() {
  await loadImportedImages();
  restoreSession();
  render();
}

init();
