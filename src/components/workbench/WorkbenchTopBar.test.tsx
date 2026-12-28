// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n";
import { WorkbenchTopBar } from "./WorkbenchTopBar";

function renderTopBar(overrides: Partial<Parameters<typeof WorkbenchTopBar>[0]> = {}) {
  const props = {
    theme: "dark" as const,
    viewMode: "single" as const,
    imageCount: 2,
    hasImages: true,
    onViewModeChange: vi.fn(),
    onToggleTheme: vi.fn(),
    onFiles: vi.fn(),
    onClear: vi.fn(),
    libraryOpen: false,
    onToggleLibrary: vi.fn(),
    inspectorOpen: true,
    onToggleInspector: vi.fn(),
    fullscreen: false,
    onToggleFullscreen: vi.fn(),
    onOpenSettings: vi.fn(),
    onAbout: vi.fn(),
    onExport: vi.fn(),
    exportDisabled: false,
    ...overrides,
  };

  render(
    <I18nProvider>
      <WorkbenchTopBar {...props} />
    </I18nProvider>,
  );

  return props;
}

afterEach(cleanup);

describe("WorkbenchTopBar", () => {
  it("switches view mode and toggles theme", async () => {
    const user = userEvent.setup();
    const props = renderTopBar();

    await user.click(screen.getByRole("button", { name: "A/B 对比" }));
    expect(props.onViewModeChange).toHaveBeenCalledWith("compare");

    await user.click(screen.getByRole("button", { name: "切换到浅色主题" }));
    expect(props.onToggleTheme).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "显示/隐藏属性栏" }));
    expect(props.onToggleInspector).toHaveBeenCalled();
  });

  it("shows shortcuts in button tooltips", () => {
    renderTopBar();

    expect(screen.getByRole("button", { name: "A/B 对比" })).toHaveAttribute(
      "title",
      "A/B 对比 · 2",
    );
    expect(screen.getByRole("button", { name: "显示/隐藏图集" })).toHaveAttribute(
      "title",
      "显示/隐藏图集 · Ctrl+B",
    );
    expect(screen.getByRole("button", { name: "设置" })).toHaveAttribute(
      "title",
      "设置 · Ctrl+,",
    );
    expect(screen.getByRole("button", { name: "显示/隐藏属性栏" })).toHaveAttribute(
      "title",
      "显示/隐藏属性栏 · Ctrl+Shift+B",
    );
    expect(screen.getByRole("button", { name: "全屏模式" })).toHaveAttribute(
      "title",
      "全屏模式 · F11",
    );
  });

  it("toggles fullscreen mode from the topbar", async () => {
    const user = userEvent.setup();
    const props = renderTopBar();

    await user.click(screen.getByRole("button", { name: "全屏模式" }));
    expect(props.onToggleFullscreen).toHaveBeenCalledOnce();
  });

  it("shows the app version next to the title", () => {
    renderTopBar();

    expect(screen.getByText(/^v\d+\.\d+\.\d+/)).toBeTruthy();
  });

  it("shows the image count and disables clearing when empty", () => {
    renderTopBar({ imageCount: 0, hasImages: false });

    expect(screen.getByText("0 张图片")).toBeTruthy();
    expect(screen.getByRole("button", { name: "清空图片" })).toBeDisabled();
  });

  it("fires export from the topbar export button and respects exportDisabled", async () => {
    const user = userEvent.setup();
    const props = renderTopBar();

    await user.click(screen.getByRole("button", { name: "导出" }));
    expect(props.onExport).toHaveBeenCalled();

    cleanup();
    renderTopBar({ exportDisabled: true });
    expect(screen.getByRole("button", { name: "导出" })).toBeDisabled();
  });
});
