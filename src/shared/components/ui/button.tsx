import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/shared/utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] text-sm font-medium transition-all duration-[var(--duration-fast)] ease-[var(--ease-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--color-ink)] text-[var(--color-canvas)] hover:bg-[var(--color-accent-deep)] shadow-[var(--shadow-card)]",
        accent:
          "bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-deep)] shadow-[var(--shadow-card)]",
        outline:
          "border border-[var(--color-line-strong)] bg-[var(--color-surface-raised)] text-[var(--color-ink)] hover:border-[var(--color-ink)] hover:bg-[var(--color-surface-muted)]",
        ghost:
          "text-[var(--color-ink-soft)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)]",
        link:
          "text-[var(--color-accent-deep)] underline-offset-4 hover:underline px-0 h-auto",
        danger:
          "bg-[var(--color-danger)] text-white hover:opacity-90 shadow-[var(--shadow-card)]",
      },
      size: {
        sm: "h-9 px-3.5",
        md: "h-11 px-5",
        lg: "h-12 px-7 text-[0.95rem]",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({
  className,
  variant,
  size,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { buttonVariants };
