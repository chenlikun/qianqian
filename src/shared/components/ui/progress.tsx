import * as React from "react";
import { cn } from "@/shared/utils/cn";

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 0-1 之间 */
  value: number;
  /** 是否使用强调色（达成率高时） */
  tone?: "accent" | "ink";
}

export function Progress({
  value,
  tone = "accent",
  className,
  ...props
}: ProgressProps) {
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]",
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-[var(--duration-normal)] ease-[var(--ease-out-expo)]",
          tone === "accent"
            ? "bg-[var(--color-accent)]"
            : "bg-[var(--color-ink)]",
        )}
        style={{ width: `${clamped * 100}%` }}
      />
    </div>
  );
}
