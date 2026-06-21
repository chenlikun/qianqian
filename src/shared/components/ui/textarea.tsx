import * as React from "react";
import { cn } from "@/shared/utils/cn";

export type TextareaProps =
  React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ className, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        className={cn(
          "flex min-h-[88px] w-full rounded-[var(--radius-md)] border border-[var(--color-line-strong)] bg-[var(--color-surface-raised)] px-3.5 py-2.5 text-[0.95rem] text-[var(--color-ink)] transition-colors duration-[var(--duration-fast)] placeholder:text-[var(--color-ink-faint)] hover:border-[var(--color-ink-faint)] focus:border-[var(--color-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-soft)] disabled:cursor-not-allowed disabled:opacity-60 resize-y",
          className,
        )}
        {...props}
      />
    );
  },
);
