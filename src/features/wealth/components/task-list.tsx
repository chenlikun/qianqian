"use client";

import * as React from "react";
import { Check, Loader2 } from "lucide-react";
import { toggleTaskAction } from "@/features/wealth/actions";
import { Badge } from "@/shared/components/ui/badge";
import { cn } from "@/shared/utils/cn";
import { TASK_TYPE_LABEL, type TaskType } from "@/shared/constants/wealth";
import { formatCurrency } from "@/shared/utils/format";
import type { WealthActionTask } from "@/core/supabase/database.types";

interface Props {
  tasks: WealthActionTask[];
  compact?: boolean;
}

export function TaskList({ tasks, compact }: Props) {
  const [pending, startTransition] = React.useTransition();

  function toggle(task: WealthActionTask) {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("taskId", task.id);
      fd.set("isCompleted", String(task.is_completed));
      await toggleTaskAction(fd);
    });
  }

  return (
    <ul className="space-y-2">
      {tasks.map((task) => {
        const target = task.target_value ?? 0;
        const hasTarget = target > 0;
        const progress = hasTarget
          ? Math.min(1, (task.current_value ?? 0) / target)
          : null;
        return (
          <li
            key={task.id}
            className={cn(
              "rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface)] px-3 py-2.5 transition-colors",
              task.is_completed && "opacity-60",
            )}
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => toggle(task)}
                disabled={pending}
                aria-label={task.is_completed ? "标记为未完成" : "标记为完成"}
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                  task.is_completed
                    ? "border-[var(--color-positive)] bg-[var(--color-positive)] text-white"
                    : "border-[var(--color-line-strong)] hover:border-[var(--color-accent)]",
                )}
              >
                {task.is_completed && <Check className="h-3 w-3" />}
                {pending && <Loader2 className="h-3 w-3 animate-spin" />}
              </button>

              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "text-sm text-[var(--color-ink)]",
                    task.is_completed && "line-through",
                  )}
                >
                  {task.title}
                </p>
              </div>

              <Badge variant="neutral" className="shrink-0">
                {TASK_TYPE_LABEL[task.task_type as TaskType] ?? task.task_type}
              </Badge>
            </div>

            {/* 可验收任务的当前值 → 目标值进度 + 影响说明 */}
            {!compact && (hasTarget || task.description) && (
              <div className="mt-2 pl-8">
                {hasTarget && (
                  <div className="mb-1.5">
                    <div className="flex items-center justify-between text-xs text-[var(--color-ink-faint)] tnum">
                      <span>
                        当前 {formatCurrency(task.current_value ?? 0)}
                      </span>
                      <span>目标 {formatCurrency(target)}</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
                      <div
                        className="h-full rounded-full bg-[var(--color-accent)] transition-[width] duration-[var(--duration-normal)]"
                        style={{ width: `${(progress ?? 0) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
                {task.description && (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--color-ink-faint)]">
                    {task.description}
                  </p>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
