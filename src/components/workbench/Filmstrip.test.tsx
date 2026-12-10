// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n";
import type { LocalImage } from "@/types";
import { Filmstrip } from "./Filmstrip";

const images: LocalImage[] = [
  { id: "one", name: "first.png", url: "blob:first", size: 1024 },
  { id: "two", name: "second.png", url: "blob:second", size: 2048 },
];

function renderFilmstrip(overrides: Partial<Parameters<typeof Filmstrip>[0]> = {}) {
  const props = {
    open: true,
    onToggle: vi.fn(),
    images,
    selectedId: "one",
    compareAId: "one",
    compareBId: "two",
    viewMode: "compare" as const,
    metadata: { one: { width: 1200, height: 800 } },
    onSelect: vi.fn(),
    onSetA: vi.fn(),
    onSetB: vi.fn(),
    onReorder: vi.fn(),
    onRename: vi.fn(),
    onToggleLibrary: vi.fn(),
    ...overrides,
  };

  render(
    <I18nProvider>
      <Filmstrip {...props} />
    </I18nProvider>,
  );

  return props;
}

afterEach(cleanup);

describe("Filmstrip", () => {
  it("sets B on click and A with Shift-click in compare mode", () => {
    const props = renderFilmstrip();

    const first = screen.getByRole("button", { name: /first\.png/ });
    const second = screen.getByRole("button", { name: /second\.png/ });

    expect(first.textContent).toContain("A");
    expect(second.textContent).toContain("B");
    expect(second).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(second);
    expect(props.onSetB).toHaveBeenCalledWith("two");

    fireEvent.click(first, { shiftKey: true });
    expect(props.onSetA).toHaveBeenCalledWith("one");
  });

  it("selects the image in single mode and shows its metadata", () => {
    const props = renderFilmstrip({ viewMode: "single" });

    const first = screen.getByRole("button", { name: /first\.png/ });
    expect(first).toHaveAttribute("title", "first.png · 1200 × 800 · 1 KB · PNG");

    fireEvent.click(first);
    expect(props.onSelect).toHaveBeenCalledWith("one");
    expect(props.onSetB).not.toHaveBeenCalled();
  });

  it("sets A/B from the thumbnail context menu", () => {
    const props = renderFilmstrip();
    const second = screen.getByRole("button", { name: /second\.png/ });

    fireEvent.contextMenu(second);
    expect(screen.getByRole("menu", { name: "second.png" })).toBeTruthy();
    fireEvent.click(screen.getByRole("menuitem", { name: "设为图片 A" }));
    expect(props.onSetA).toHaveBeenCalledWith("two");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("renames an image from the context menu without changing its extension", () => {
    const props = renderFilmstrip();
    const second = screen.getByRole("button", { name: /second\.png/ });

    fireEvent.contextMenu(second);
    fireEvent.click(screen.getByRole("menuitem", { name: "重命名" }));

    const input = screen.getByLabelText("文件名") as HTMLInputElement;
    expect(input.value).toBe("second");
    fireEvent.change(input, { target: { value: "renamed copy" } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));

    expect(props.onRename).toHaveBeenCalledWith("two", "renamed copy.png");
  });

  it("reorders images by dragging a thumbnail", () => {
    const props = renderFilmstrip();
    const first = screen.getByTestId("filmstrip-one");
    const second = screen.getByTestId("filmstrip-two");
    const dataTransfer = {
      effectAllowed: "",
      dropEffect: "",
      setData: vi.fn(),
      getData: vi.fn(() => "one"),
    };

    fireEvent.dragStart(first, { dataTransfer });
    fireEvent.dragOver(second.parentElement as HTMLElement, {
      dataTransfer,
      clientX: 1,
    });
    expect(second.parentElement?.className).toContain("is-drop-after");

    fireEvent.drop(second.parentElement as HTMLElement, { dataTransfer });
    expect(props.onReorder).toHaveBeenCalledWith("one", 2);
  });

  it("requests collapse and expand from the toggle buttons", () => {
    const props = renderFilmstrip();
    const strip = screen.getByTestId("filmstrip");

    expect(strip).toHaveAttribute("data-expanded", "true");
    fireEvent.click(screen.getByRole("button", { name: "收起图片栏" }));
    expect(props.onToggle).toHaveBeenCalledOnce();

    cleanup();
    renderFilmstrip({ open: false });
    expect(screen.getByTestId("filmstrip")).toHaveAttribute("data-expanded", "false");
    fireEvent.click(screen.getByRole("button", { name: "展开图片栏" }));
  });
});
