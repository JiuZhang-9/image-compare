import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  FolderSearch,
  GripVertical,
  Link2,
  Pencil,
  SlidersHorizontal,
} from "lucide-react";
import { IconButton } from "@/ui";
import { cn } from "@/ui";
import type { ImageMetadata } from "@/hooks/useImageMetadata";
import type { LocalImage, ViewMode } from "@/types";
import { formatFileSize, getImageFormat } from "@/utils/fileInfo";
import {
  copyImageToClipboard,
  copyTextToClipboard,
  showLocalPathInFolder,
} from "@/utils/imageClipboard";
import { getHorizontalDragAutoScrollAmount } from "@/utils/sidebarReorder";
import { useI18n } from "@/useI18n";
import { RenameDialog } from "@/components/RenameDialog";

type FilmstripProps = {
  open: boolean;
  onToggle: () => void;
  images: LocalImage[];
  selectedId: string | null;
  compareAId: string | null;
  compareBId: string | null;
  viewMode: ViewMode;
  metadata: Record<string, ImageMetadata>;
  onSelect: (id: string) => void;
  onSetA: (id: string) => void;
  onSetB: (id: string) => void;
  onReorder: (id: string, toIndex: number) => void;
  onRename: (id: string, name: string) => void;
  onToggleLibrary: () => void;
};

type ContextMenuState = {
  x: number;
  y: number;
  imageId: string;
};

type DropTarget = {
  imageId: string;
  insertionIndex: number;
  edge: "before" | "after";
};

function dimensionsOf(
  image: LocalImage,
  metadata: Record<string, ImageMetadata>,
): string {
  const info = metadata[image.id];
  return info ? `${info.width} × ${info.height}` : "—";
}

function MenuButton({
  icon,
  label,
  onClick,
  disabled = false,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      className="flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-left text-body text-app-text hover:bg-app-surface-hover disabled:pointer-events-none disabled:opacity-45"
      onClick={onClick}
    >
      {icon}
      {label}
    </button>
  );
}

function FilmstripComponent({
  open,
  onToggle,
  images,
  selectedId,
  compareAId,
  compareBId,
  viewMode,
  metadata,
  onSelect,
  onSetA,
  onSetB,
  onReorder,
  onRename,
  onToggleLibrary,
}: FilmstripProps) {
  const { t } = useI18n();
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [filmCursor, setFilmCursor] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
  const [renameTarget, setRenameTarget] = useState<LocalImage | null>(null);
  const [draggedImageId, setDraggedImageId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  const [actionNotice, setActionNotice] = useState("");
  const contextMenuRef = useRef<HTMLDivElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    if (!actionNotice) {
      return;
    }

    const timer = window.setTimeout(() => setActionNotice(""), 2600);
    return () => window.clearTimeout(timer);
  }, [actionNotice]);

  const cursorImageId = viewMode === "compare" ? compareBId : selectedId;

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;

    if (!open || !scroller || !cursorImageId) {
      setFilmCursor(null);
      return;
    }

    const target = Array.from(
      scroller.querySelectorAll<HTMLElement>('[data-testid^="filmstrip-"]'),
    ).find((element) => element.dataset.testid === `filmstrip-${cursorImageId}`);
    const frame =
      target?.firstElementChild instanceof HTMLElement ? target.firstElementChild : null;

    if (!frame) {
      setFilmCursor(null);
      return;
    }

    const update = () => {
      const scrollerRect = scroller.getBoundingClientRect();
      const frameRect = frame.getBoundingClientRect();
      const next = {
        left: frameRect.left - scrollerRect.left + scroller.scrollLeft - 3,
        top: frameRect.top - scrollerRect.top + scroller.scrollTop - 3,
        width: frameRect.width + 6,
        height: frameRect.height + 6,
      };

      setFilmCursor((previous) =>
        previous &&
        Math.abs(previous.left - next.left) < 0.5 &&
        Math.abs(previous.top - next.top) < 0.5 &&
        Math.abs(previous.width - next.width) < 0.5 &&
        Math.abs(previous.height - next.height) < 0.5
          ? previous
          : next,
      );
    };

    update();
    scroller.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    let observer: ResizeObserver | undefined;

    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(update);
      observer.observe(scroller);
      observer.observe(frame);
    }

    return () => {
      scroller.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, [cursorImageId, images, open, viewMode]);

  const handleClick = (event: ReactMouseEvent<HTMLButtonElement>, id: string) => {
    if (viewMode === "compare") {
      if (event.shiftKey) {
        onSetA(id);
      } else {
        onSetB(id);
      }
      return;
    }

    onSelect(id);
  };

  const handleContextMenu = (
    event: ReactMouseEvent<HTMLButtonElement>,
    imageId: string,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    setContextMenu({ x: event.clientX, y: event.clientY, imageId });
  };

  function clearDragState() {
    setDraggedImageId(null);
    setDropTarget(null);
  }

  function handleDragStart(event: React.DragEvent<HTMLButtonElement>, imageId: string) {
    setDraggedImageId(imageId);
    setDropTarget(null);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", imageId);
  }

  function handleDragOver(
    event: React.DragEvent<HTMLDivElement>,
    imageId: string,
    index: number,
  ) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";

    const scroller = scrollerRef.current;

    if (scroller) {
      const bounds = scroller.getBoundingClientRect();
      const scrollAmount = getHorizontalDragAutoScrollAmount(
        event.clientX,
        bounds.left,
        bounds.right,
      );

      if (scrollAmount !== 0) {
        scroller.scrollLeft += scrollAmount;
      }
    }

    if (draggedImageId === imageId) {
      setDropTarget(null);
      return;
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    const edge = event.clientX < bounds.left + bounds.width / 2 ? "before" : "after";

    setDropTarget({
      imageId,
      insertionIndex: index + (edge === "after" ? 1 : 0),
      edge,
    });
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const imageId = draggedImageId || event.dataTransfer.getData("text/plain");

    if (imageId && dropTarget) {
      onReorder(imageId, dropTarget.insertionIndex);
    }

    clearDragState();
  }

  const contextImage = contextMenu
    ? (images.find((image) => image.id === contextMenu.imageId) ?? null)
    : null;

  async function copyImage(image: LocalImage) {
    try {
      await copyImageToClipboard(image);
      setActionNotice(t("copiedImage"));
    } catch {
      setActionNotice(t("copyFailed"));
    }
  }

  async function copyPath(image: LocalImage) {
    if (!image.path) {
      return;
    }

    try {
      await copyTextToClipboard(image.path);
      setActionNotice(t("copiedPath"));
    } catch {
      setActionNotice(t("copyFailed"));
    }
  }

  async function revealImage(image: LocalImage) {
    if (!image.path) {
      return;
    }

    const revealed = await showLocalPathInFolder(image.path);

    if (!revealed) {
      setActionNotice(t("revealFailed"));
    }
  }

  return (
    <>
      <div
        className="wb-filmstrip flex shrink-0 overflow-hidden border-t border-app-border bg-app-surface"
        style={{ height: open ? "var(--layout-filmstrip)" : "2rem" }}
        data-testid="filmstrip"
        data-expanded={open ? "true" : "false"}
      >
        {open ? (
          <>
            <div
              ref={scrollerRef}
              className="ui-scrollbar relative flex h-full min-w-0 flex-1 items-start gap-2 overflow-x-auto px-3 py-2"
              aria-label={t("imageList")}
            >
              {images.length === 0 ? (
                <p className="self-center px-2 text-caption text-app-subtle">
                  {t("importHint")}
                </p>
              ) : (
                images.map((image, index) => {
                  const role =
                    viewMode === "compare"
                      ? image.id === compareAId
                        ? "A"
                        : image.id === compareBId
                          ? "B"
                          : null
                      : null;
                  const selected =
                    viewMode === "compare"
                      ? image.id === compareBId
                      : image.id === selectedId;

                  return (
                    <div
                      key={image.id}
                      className={[
                        "wb-filmstrip-item relative shrink-0",
                        draggedImageId === image.id ? "is-dragging" : "",
                        dropTarget?.imageId === image.id
                          ? `is-drop-${dropTarget.edge}`
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onDragOver={(event) => handleDragOver(event, image.id, index)}
                      onDrop={handleDrop}
                    >
                      <button
                        type="button"
                        draggable
                        data-testid={`filmstrip-${image.id}`}
                        aria-pressed={selected}
                        onClick={(event) => handleClick(event, image.id)}
                        onContextMenu={(event) => handleContextMenu(event, image.id)}
                        onDragStart={(event) => handleDragStart(event, image.id)}
                        onDragEnd={clearDragState}
                        title={`${image.name} · ${dimensionsOf(image, metadata)} · ${formatFileSize(image.size)} · ${getImageFormat(image.name)}`}
                        className="group flex w-28 shrink-0 flex-col gap-1 text-left"
                      >
                        <span className="relative h-14 overflow-hidden rounded-xs bg-app-surface-2">
                          {image.thumbnailUrl || image.width ? (
                            <img
                              src={image.thumbnailUrl ?? image.url}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              draggable={false}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span
                              className="block h-full w-full bg-app-surface-2"
                              aria-hidden="true"
                            />
                          )}
                          {role ? (
                            <span
                              aria-hidden="true"
                              className={cn(
                                "absolute top-1 left-1 grid size-5 place-items-center rounded-xs text-caption font-bold",
                                role === "A"
                                  ? "bg-role-a text-role-a-contrast"
                                  : "bg-role-b text-role-b-contrast",
                              )}
                            >
                              {role}
                            </span>
                          ) : null}
                          <span className="filmstrip-grip" aria-hidden="true">
                            <GripVertical size={13} />
                          </span>
                        </span>
                        <span
                          className={cn(
                            "truncate text-caption",
                            selected ? "text-app-text" : "text-app-muted",
                          )}
                        >
                          {image.name}
                        </span>
                      </button>
                    </div>
                  );
                })
              )}
              {filmCursor ? (
                <span
                  className="film-cursor"
                  aria-hidden="true"
                  data-testid="filmstrip-cursor"
                  style={{
                    left: `${filmCursor.left}px`,
                    top: `${filmCursor.top}px`,
                    width: `${filmCursor.width}px`,
                    height: `${filmCursor.height}px`,
                  }}
                />
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-1 border-l border-app-border px-2">
              <IconButton
                label={t("toggleLibrary")}
                shortcut="Ctrl+B"
                onClick={onToggleLibrary}
              >
                <SlidersHorizontal size={16} aria-hidden="true" />
              </IconButton>
              <IconButton label={t("collapseFilmstrip")} onClick={onToggle}>
                <ChevronDown size={16} aria-hidden="true" />
              </IconButton>
            </div>
          </>
        ) : (
          <button
            type="button"
            className="flex h-8 w-full items-center justify-between gap-2 px-3 text-left text-caption text-app-muted transition-colors duration-150 hover:bg-app-surface-hover hover:text-app-text"
            onClick={onToggle}
            aria-label={t("expandFilmstrip")}
            title={t("expandFilmstrip")}
          >
            <span className="flex items-center gap-2">
              <ChevronUp size={15} aria-hidden="true" />
              {t("expandFilmstrip")}
            </span>
            <span className="tabular-nums">
              {images.length} {t("imagesUnit")}
            </span>
          </button>
        )}
      </div>

      {contextMenu && contextImage
        ? createPortal(
            <div
              ref={contextMenuRef}
              role="menu"
              aria-label={contextImage.name}
              className="fixed z-50 min-w-52 rounded-control border border-app-border bg-app-surface-raised p-1 shadow-popover"
              style={{
                left: Math.max(8, Math.min(contextMenu.x, window.innerWidth - 240)),
                top: Math.max(
                  8,
                  Math.min(
                    contextMenu.y,
                    window.innerHeight - (viewMode === "compare" ? 300 : 180),
                  ),
                ),
              }}
              onPointerDown={(event) => event.stopPropagation()}
            >
              <MenuButton
                icon={<Pencil size={14} aria-hidden="true" />}
                label={t("rename")}
                onClick={() => {
                  setContextMenu(null);
                  setRenameTarget(contextImage);
                }}
              />
              <MenuButton
                icon={<Copy size={14} aria-hidden="true" />}
                label={t("copyImage")}
                onClick={() => {
                  setContextMenu(null);
                  void copyImage(contextImage);
                }}
              />
              <MenuButton
                icon={<FolderSearch size={14} aria-hidden="true" />}
                label={t("revealInFolder")}
                disabled={!contextImage.path}
                onClick={() => {
                  setContextMenu(null);
                  void revealImage(contextImage);
                }}
              />
              <MenuButton
                icon={<Link2 size={14} aria-hidden="true" />}
                label={t("copyPath")}
                disabled={!contextImage.path}
                onClick={() => {
                  setContextMenu(null);
                  void copyPath(contextImage);
                }}
              />

              {viewMode === "compare" ? (
                <>
                  <div className="my-1 h-px bg-app-border" role="separator" />
                  <MenuButton
                    icon={
                      <span
                        aria-hidden="true"
                        className="grid size-5 place-items-center rounded-xs bg-role-a text-caption font-bold text-role-a-contrast"
                      >
                        A
                      </span>
                    }
                    label={t("setAsImageA")}
                    disabled={contextImage.id === compareAId}
                    onClick={() => {
                      setContextMenu(null);
                      onSetA(contextImage.id);
                    }}
                  />
                  <MenuButton
                    icon={
                      <span
                        aria-hidden="true"
                        className="grid size-5 place-items-center rounded-xs bg-role-b text-caption font-bold text-role-b-contrast"
                      >
                        B
                      </span>
                    }
                    label={t("setAsImageB")}
                    disabled={contextImage.id === compareBId}
                    onClick={() => {
                      setContextMenu(null);
                      onSetB(contextImage.id);
                    }}
                  />
                </>
              ) : null}
            </div>,
            document.body,
          )
        : null}

      <RenameDialog
        image={renameTarget}
        onClose={() => setRenameTarget(null)}
        onRename={onRename}
      />

      {actionNotice ? (
        <div
          className="fixed bottom-14 left-1/2 z-50 -translate-x-1/2 rounded-control border border-app-border bg-app-surface-raised px-3 py-2 text-caption text-app-text shadow-popover"
          role="status"
        >
          {actionNotice}
        </div>
      ) : null}
    </>
  );
}

export const Filmstrip = memo(FilmstripComponent);
