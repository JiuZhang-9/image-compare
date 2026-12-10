import { createRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SplitDivider } from "./SplitDivider";

describe("SplitDivider", () => {
  it("exposes separator semantics", () => {
    render(
      <SplitDivider
        containerRef={createRef<HTMLDivElement>()}
        value={50}
        onChange={() => undefined}
        label="A/B 分隔位置"
      />,
    );

    const separator = screen.getByRole("separator", { name: "A/B 分隔位置" });

    expect(separator).toHaveAttribute("aria-orientation", "vertical");
    expect(separator).toHaveAttribute("aria-valuemin", "0");
    expect(separator).toHaveAttribute("aria-valuemax", "100");
    expect(separator).toHaveAttribute("aria-valuenow", "50");
    expect(separator).toHaveAttribute("tabindex", "0");
  });

  it("adjusts with arrow keys and Shift", () => {
    const onChange = vi.fn();
    render(
      <SplitDivider
        containerRef={createRef<HTMLDivElement>()}
        value={50}
        onChange={onChange}
        label="A/B 分隔位置"
      />,
    );
    const separator = screen.getByRole("separator");

    fireEvent.keyDown(separator, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith(52);

    fireEvent.keyDown(separator, { key: "ArrowLeft", shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith(49);

    fireEvent.keyDown(separator, { key: "ArrowLeft", ctrlKey: true });
    expect(onChange).toHaveBeenLastCalledWith(40);
  });

  it("uses fine and coarse modifiers while dragging", () => {
    const onChange = vi.fn();
    const container = document.createElement("div");
    container.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        right: 1000,
        bottom: 500,
        width: 1000,
        height: 500,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

    render(
      <SplitDivider
        containerRef={{ current: container }}
        value={50}
        onChange={onChange}
        label="A/B 分隔位置"
      />,
    );

    fireEvent.pointerDown(screen.getByRole("separator"), {
      clientX: 500,
      clientY: 250,
      pointerId: 1,
      shiftKey: true,
    });
    fireEvent.pointerMove(window, {
      clientX: 700,
      clientY: 250,
      pointerId: 1,
      shiftKey: true,
    });
    expect(onChange).toHaveBeenLastCalledWith(55);
    fireEvent.pointerUp(window, { pointerId: 1 });

    fireEvent.pointerDown(screen.getByRole("separator"), {
      clientX: 500,
      clientY: 250,
      pointerId: 2,
    });
    fireEvent.pointerMove(window, {
      clientX: 500,
      clientY: 250,
      pointerId: 2,
      ctrlKey: true,
    });
    fireEvent.pointerMove(window, {
      clientX: 600,
      clientY: 250,
      pointerId: 2,
      ctrlKey: true,
    });
    expect(onChange).toHaveBeenLastCalledWith(70);
    fireEvent.pointerUp(window, { pointerId: 2 });
  });

  it("moves the pivot horizontally by default and vertically with Shift", () => {
    const onPivotChange = vi.fn();
    const container = document.createElement("div");
    container.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        right: 1000,
        bottom: 500,
        width: 1000,
        height: 500,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

    const view = render(
      <SplitDivider
        containerRef={{ current: container }}
        containerSize={{ width: 1000, height: 500 }}
        value={50}
        onChange={() => undefined}
        pivot={{ x: 500, y: 250 }}
        onPivotChange={onPivotChange}
        label="A/B 分隔位置"
      />,
    );

    const separator = screen.getByRole("separator");
    fireEvent.pointerDown(separator, {
      clientX: 500,
      clientY: 250,
      pointerId: 1,
    });
    fireEvent.pointerMove(window, {
      clientX: 650,
      clientY: 250,
      pointerId: 1,
    });
    expect(onPivotChange).toHaveBeenLastCalledWith({ x: 650, y: 250 });
    fireEvent.pointerUp(window, { pointerId: 1 });

    view.rerender(
      <SplitDivider
        containerRef={{ current: container }}
        containerSize={{ width: 1000, height: 500 }}
        value={50}
        onChange={() => undefined}
        pivot={{ x: 650, y: 250 }}
        onPivotChange={onPivotChange}
        label="A/B 分隔位置"
      />,
    );

    fireEvent.pointerDown(separator, {
      clientX: 650,
      clientY: 250,
      pointerId: 2,
      shiftKey: true,
    });
    fireEvent.pointerMove(window, {
      clientX: 650,
      clientY: 330,
      pointerId: 2,
      shiftKey: true,
    });
    expect(onPivotChange).toHaveBeenLastCalledWith({ x: 650, y: 330 });
    fireEvent.pointerUp(window, { pointerId: 2 });
  });

  it("moves the pivot with horizontal and vertical arrow keys", () => {
    const onPivotChange = vi.fn();
    render(
      <SplitDivider
        containerRef={createRef<HTMLDivElement>()}
        containerSize={{ width: 1000, height: 500 }}
        value={50}
        onChange={() => undefined}
        pivot={{ x: 500, y: 250 }}
        onPivotChange={onPivotChange}
        label="A/B 分隔位置"
      />,
    );

    const separator = screen.getByRole("separator");
    fireEvent.keyDown(separator, { key: "ArrowRight" });
    expect(onPivotChange).toHaveBeenLastCalledWith({ x: 520, y: 250 });

    fireEvent.keyDown(separator, { key: "ArrowDown" });
    expect(onPivotChange).toHaveBeenLastCalledWith({ x: 500, y: 260 });
  });

  it("derives the percentage from the container rect on pointer down", () => {
    const onChange = vi.fn();
    const container = document.createElement("div");
    container.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        right: 1000,
        bottom: 500,
        width: 1000,
        height: 500,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

    render(
      <SplitDivider
        containerRef={{ current: container }}
        value={50}
        onChange={onChange}
        label="A/B 分隔位置"
      />,
    );

    fireEvent.pointerDown(screen.getByRole("separator"), { clientX: 700 });
    expect(onChange).toHaveBeenLastCalledWith(70);
    fireEvent.pointerUp(window);
  });

  it("clamps to the allowed range", () => {
    const onChange = vi.fn();
    render(
      <SplitDivider
        containerRef={createRef<HTMLDivElement>()}
        value={97}
        onChange={onChange}
        label="A/B 分隔位置"
      />,
    );

    fireEvent.keyDown(screen.getByRole("separator"), {
      key: "ArrowRight",
      shiftKey: true,
    });
    expect(onChange).toHaveBeenLastCalledWith(98);
  });

  it("rotates with the arc handle keyboard", () => {
    const onAngleChange = vi.fn();
    render(
      <SplitDivider
        containerRef={createRef<HTMLDivElement>()}
        value={50}
        onChange={() => undefined}
        angle={0}
        onAngleChange={onAngleChange}
        label="A/B 分隔位置"
        rotateLabel="旋转对比条"
      />,
    );

    const [topHandle] = screen.getAllByRole("slider", { name: "旋转对比条" });

    fireEvent.keyDown(topHandle, { key: "ArrowRight" });
    expect(onAngleChange).toHaveBeenLastCalledWith(5);

    fireEvent.keyDown(topHandle, { key: "ArrowRight", shiftKey: true });
    expect(onAngleChange).toHaveBeenLastCalledWith(1);

    fireEvent.keyDown(topHandle, { key: "ArrowRight", ctrlKey: true });
    expect(onAngleChange).toHaveBeenLastCalledWith(15);

    fireEvent.keyDown(topHandle, { key: "Home" });
    expect(onAngleChange).toHaveBeenLastCalledWith(0);
  });

  it("reports horizontal orientation at the parallel angle", () => {
    render(
      <SplitDivider
        containerRef={createRef<HTMLDivElement>()}
        value={50}
        onChange={() => undefined}
        angle={90}
        onAngleChange={() => undefined}
        label="A/B 分隔位置"
        rotateLabel="旋转对比条"
      />,
    );

    expect(screen.getByRole("separator")).toHaveAttribute(
      "aria-orientation",
      "horizontal",
    );
    expect(screen.getAllByRole("slider", { name: "旋转对比条" })[0]).toHaveAttribute(
      "aria-valuemax",
      "90",
    );
  });

  it("rotates by dragging an arc handle around the pivot", () => {
    const onAngleChange = vi.fn();
    const container = document.createElement("div");
    container.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        right: 1000,
        bottom: 500,
        width: 1000,
        height: 500,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

    render(
      <SplitDivider
        containerRef={{ current: container }}
        value={50}
        onChange={() => undefined}
        angle={0}
        onAngleChange={onAngleChange}
        label="A/B 分隔位置"
        rotateLabel="旋转对比条"
      />,
    );

    const [topHandle] = screen.getAllByRole("slider", { name: "旋转对比条" });

    fireEvent.pointerDown(topHandle, {
      clientX: 500,
      clientY: 50,
      pointerId: 1,
    });
    fireEvent.pointerMove(window, {
      clientX: 700,
      clientY: 50,
      pointerId: 1,
    });

    expect(onAngleChange).toHaveBeenLastCalledWith(45);
    fireEvent.pointerUp(window, { pointerId: 1 });
  });
});
