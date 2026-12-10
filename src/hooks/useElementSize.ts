import { useEffect, useState, type RefObject } from "react";

export type ElementSize = {
  width: number;
  height: number;
};

/**
 * Measure an element and keep its size in sync with ResizeObserver.
 * `enabled` lets conditionally rendered containers re-measure when they mount.
 */
export function useElementSize(
  ref: RefObject<HTMLElement | null>,
  enabled = true,
): ElementSize {
  const [size, setSize] = useState<ElementSize>({ width: 0, height: 0 });

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const element = ref.current;

    if (!element) {
      return;
    }

    const target = element;

    function update() {
      setSize({
        width: target.clientWidth,
        height: target.clientHeight,
      });
    }

    update();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);

      return () => {
        window.removeEventListener("resize", update);
      };
    }

    const observer = new ResizeObserver(update);
    observer.observe(element);

    return () => observer.disconnect();
  }, [enabled, ref]);

  return size;
}
