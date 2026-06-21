import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/shared/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        neutral:
          "bg-[var(--color-surface-muted)] text-[var(--color-ink-soft)] border border-[var(--color-line)]",
        accent:
          "bg-[var(--color-accent-soft)] text-[var(--color-accent-deep)] border border-transparent",
        positive:
          "bg-[oklch(94%_0.04_150)] text-[var(--color-positive)] border border-transparent",
        warning:
          "bg-[oklch(94%_0.05_55)] text-[var(--color-warning)] border border-transparent",
        danger:
          "bg-[oklch(94%_0.04_28)] text-[var(--color-danger)] border border-transparent",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
