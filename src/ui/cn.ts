import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge 默认不认识 tokens.css 里的自定义字号与颜色；不注册的话
// 像 `text-caption text-app-muted` 会被当成两个颜色类，前者被后者覆盖掉。
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      rounded: [{ rounded: ["control", "segment", "dialog"] }],
      "font-size": [
        {
          text: ["ui-xs", "ui-sm", "ui", "ui-md", "caption", "body", "title", "display"],
        },
      ],
      "text-color": [
        {
          text: [
            "app-bg",
            "app-surface",
            "app-surface-2",
            "app-surface-raised",
            "app-surface-hover",
            "app-surface-active",
            "app-border",
            "app-border-strong",
            "app-text",
            "app-muted",
            "app-subtle",
            "app-accent",
            "app-accent-hover",
            "app-accent-contrast",
            "app-accent-line",
            "app-danger",
            "app-danger-contrast",
            "app-success",
            "app-warning",
            "app-canvas",
            "app-overlay",
            "app-overlay-text",
            "role-a",
            "role-b",
            "role-a-contrast",
            "role-b-contrast",
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
