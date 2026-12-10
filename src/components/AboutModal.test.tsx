// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AppPreferences } from "@/hooks/useAppPreferences";
import type { AutoUpdater } from "@/hooks/useAutoUpdater";
import { I18nProvider } from "@/i18n";
import AboutModal from "./AboutModal";

function renderAbout() {
  const preferences = {
    themePreference: "dark",
    resolvedTheme: "dark",
    setThemePreference: vi.fn(),
    toggleTheme: vi.fn(),
    motion: "full",
    setMotion: vi.fn(),
    appSettings: {
      launchAtLogin: false,
      closeToTray: false,
      autoCheckUpdates: true,
      uiScale: 100,
    },
    updateAppSettings: vi.fn(),
  } as AppPreferences;

  const updater = {
    state: { status: "idle" },
    info: {
      version: "1.3.0-team.1",
      name: "图片对比工具",
      packaged: true,
      platform: "win32",
    },
    check: vi.fn(),
    download: vi.fn(),
    install: vi.fn(),
  } as AutoUpdater;

  const onClose = vi.fn();

  render(
    <I18nProvider>
      <AboutModal onClose={onClose} preferences={preferences} updater={updater} />
    </I18nProvider>,
  );

  return { preferences, updater, onClose };
}

describe("AboutModal", () => {
  beforeEach(() => localStorage.setItem("image-viewer-language", "zh"));
  afterEach(cleanup);

  it("shows app, update, repo, changelog, and disclaimer information", () => {
    renderAbout();

    expect(screen.getByRole("dialog", { name: "关于" })).toBeDefined();
    expect(screen.getByText("应用版本 1.3.0-team.1")).toBeDefined();
    expect(screen.getByRole("button", { name: /打开 GitHub 仓库/ })).toBeDefined();
    expect(screen.getByText("Electron 44")).toBeDefined();
    expect(screen.getAllByText("v1.3.0-team.1").length).toBeGreaterThan(0);
    expect(screen.getByText("免责说明")).toBeDefined();
    expect(screen.getByText("使用说明")).toBeDefined();
  });

  it("removes QR codes and QQ group content", () => {
    renderAbout();

    expect(screen.queryByText("QQ 交流群")).toBeNull();
    expect(screen.queryByText(/748934113/)).toBeNull();
    expect(screen.queryByText("微信支持")).toBeNull();
    expect(screen.queryByText("支付宝支持")).toBeNull();
  });

  it("triggers an update check and closes with Escape", async () => {
    const { updater, onClose } = renderAbout();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "检查更新" }));
    expect(updater.check).toHaveBeenCalledOnce();

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledOnce();
  });
});
