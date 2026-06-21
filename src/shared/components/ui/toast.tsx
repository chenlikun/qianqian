"use client";

import * as React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/shared/utils/cn";

type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
}

interface ToastContextValue {
  toast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

let toastId = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const remove = React.useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = React.useCallback(
    (message: string, tone: ToastTone = "info") => {
      const id = ++toastId;
      setToasts((prev) => [...prev, { id, tone, message }]);
      window.setTimeout(() => remove(id), 3500);
    },
    [remove],
  );

  const value = React.useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <ToastCard key={t.id} item={t} onClose={() => remove(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

const TONE_CONFIG: Record<
  ToastTone,
  { icon: React.ReactNode; className: string }
> = {
  success: {
    icon: <CheckCircle2 className="h-4 w-4" />,
    className: "border-[var(--color-positive)]/30 text-[var(--color-positive)]",
  },
  error: {
    icon: <AlertCircle className="h-4 w-4" />,
    className: "border-[var(--color-danger)]/30 text-[var(--color-danger)]",
  },
  info: {
    icon: <Info className="h-4 w-4" />,
    className: "border-[var(--color-accent)]/30 text-[var(--color-accent-deep)]",
  },
};

function ToastCard({
  item,
  onClose,
}: {
  item: ToastItem;
  onClose: () => void;
}) {
  const cfg = TONE_CONFIG[item.tone];
  return (
    <div
      className={cn(
        "animate-fade-up pointer-events-auto flex w-full max-w-sm items-center gap-2.5 rounded-[var(--radius-md)] border bg-[var(--color-surface-raised)] px-4 py-3 shadow-[var(--shadow-raised)]",
        cfg.className,
      )}
      role="status"
    >
      <span className="shrink-0">{cfg.icon}</span>
      <p className="flex-1 text-sm text-[var(--color-ink)]">{item.message}</p>
      <button
        type="button"
        onClick={onClose}
        className="shrink-0 text-[var(--color-ink-faint)] hover:text-[var(--color-ink)]"
        aria-label="关闭"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast 必须在 ToastProvider 内使用");
  }
  return ctx;
}
