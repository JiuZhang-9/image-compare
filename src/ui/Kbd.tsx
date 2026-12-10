import type { ReactNode } from "react";
import { cn } from "./cn";

export function Kbd({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <kbd
      className={cn(
        "inline-block rounded-xs border border-app-border bg-app-surface-2 px-1.5 py-0.5 text-caption text-app-text",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
