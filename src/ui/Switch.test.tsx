// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Switch } from "./Switch";

afterEach(cleanup);

describe("Switch", () => {
  it("exposes switch semantics and toggles", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();

    render(<Switch checked={false} onChange={onChange} label="自动检查更新" />);

    const control = screen.getByRole("switch", { name: "自动检查更新" });
    expect(control).toHaveAttribute("aria-checked", "false");

    await user.click(control);
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
