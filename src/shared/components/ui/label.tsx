import * as React from "react";
import { cn } from "@/shared/utils/cn";

export type LabelProps = React.LabelHTMLAttributes<HTMLLabelElement>;

export function Label({ className, ...props }: LabelProps) {
  return (
    <label
      className={cn(
        "text-sm font-medium text-[var(--color-ink-soft)] leading-tight",
        className,
      )}
      {...props}
    />
  );
}
