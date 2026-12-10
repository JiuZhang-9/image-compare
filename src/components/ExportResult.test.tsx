// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n";
import { ExportResult } from "./ExportResult";

function renderResult(onAutoClose = vi.fn()) {
  render(
    <I18nProvider>
      <ExportResult
        path="D:/Temp/export.mp4"
        canOpen={false}
        onOpen={() => undefined}
        onReveal={() => undefined}
        autoCloseMs={3000}
        onAutoClose={onAutoClose}
      />
    </I18nProvider>,
  );

  return onAutoClose;
}

describe("ExportResult", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("closes after the three-second countdown", () => {
    const onAutoClose = renderResult();

    act(() => vi.advanceTimersByTime(2999));
    expect(onAutoClose).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(onAutoClose).toHaveBeenCalledOnce();
  });

  it("restarts with a one-second delay when the toast is clicked", () => {
    const onAutoClose = renderResult();

    act(() => vi.advanceTimersByTime(1500));
    fireEvent.click(screen.getByText("D:/Temp/export.mp4"));

    act(() => vi.advanceTimersByTime(900));
    expect(onAutoClose).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(100));
    expect(onAutoClose).toHaveBeenCalledOnce();
  });
});
