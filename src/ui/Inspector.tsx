import type { ReactNode } from "react";
import { cn } from "./cn";

type InspectorSectionProps = {
  title?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function InspectorSection({ title, children, className }: InspectorSectionProps) {
  return (
    <section className={cn("border-b border-app-border px-4 py-3.5", className)}>
      {title ? (
        <h3 className="mb-2 text-caption font-semibold text-app-subtle">{title}</h3>
      ) : null}
      {children}
    </section>
  );
}

type InspectorRowProps = {
  label: ReactNode;
  value: ReactNode;
  title?: string;
  className?: string;
};

export function InspectorRow({ label, value, title, className }: InspectorRowProps) {
  return (
    <div className={cn("flex h-8 items-center justify-between gap-3", className)}>
      <span className="shrink-0 whitespace-nowrap text-caption text-app-muted">
        {label}
      </span>
      <span
        className="min-w-0 truncate text-right text-body text-app-text tabular-nums"
        title={title}
      >
        {value}
      </span>
    </div>
  );
}

type InspectorPairRowProps = {
  label: ReactNode;
  a: ReactNode;
  b: ReactNode;
  title?: string;
};

export function InspectorPairRow({ label, a, b, title }: InspectorPairRowProps) {
  return (
    <div className="flex items-start justify-between gap-3 py-1">
      <span className="shrink-0 whitespace-nowrap pt-0.5 text-caption text-app-muted">
        {label}
      </span>
      <div className="grid min-w-0 gap-0.5 text-right text-body text-app-text tabular-nums">
        <span className="truncate" title={title}>
          <span className="mr-1 text-caption font-semibold text-app-subtle">A</span>
          {a}
        </span>
        <span className="truncate">
          <span className="mr-1 text-caption font-semibold text-app-subtle">B</span>
          {b}
        </span>
      </div>
    </div>
  );
}
