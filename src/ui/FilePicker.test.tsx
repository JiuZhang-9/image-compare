import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FilePicker } from "./FilePicker";

describe("FilePicker", () => {
  it("opens the hidden file input from a real button", async () => {
    const user = userEvent.setup();
    const clickSpy = vi
      .spyOn(HTMLInputElement.prototype, "click")
      .mockImplementation(() => undefined);

    render(
      <FilePicker label="导入图片" onFiles={() => undefined}>
        导入
      </FilePicker>,
    );

    await user.click(screen.getByRole("button", { name: "导入图片" }));
    expect(clickSpy).toHaveBeenCalledOnce();
    clickSpy.mockRestore();
  });

  it("passes selected files and resets the input", () => {
    const onFiles = vi.fn();
    const { container } = render(
      <FilePicker label="导入图片" onFiles={onFiles}>
        导入
      </FilePicker>,
    );
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');

    expect(input).not.toBeNull();
    if (!input) return;

    const files = [new File(["a"], "a.png", { type: "image/png" })];
    fireEvent.change(input, { target: { files } });

    expect(onFiles).toHaveBeenCalledOnce();
    expect(files[0]?.name).toBe("a.png");
    expect(input.value).toBe("");
  });
});
