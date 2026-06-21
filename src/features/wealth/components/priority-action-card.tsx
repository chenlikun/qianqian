import { Target, ArrowRight, HelpCircle } from "lucide-react";
import type { DiagnosisResult } from "@/features/wealth/calculators/diagnosis";
import { Badge } from "@/shared/components/ui/badge";
import { formatCurrency } from "@/shared/utils/format";
import { cn } from "@/shared/utils/cn";

const STATUS_BADGE: Record<
  DiagnosisResult["statusLabel"],
  { variant: "positive" | "warning" | "danger" | "neutral" | "accent"; text: string }
> = {
  normal: { variant: "positive", text: "正常推进" },
  slight_off: { variant: "warning", text: "轻微偏离" },
  off_track: { variant: "danger", text: "明显偏离" },
  data_needed: { variant: "neutral", text: "数据不足" },
  near_goal: { variant: "accent", text: "已接近目标" },
};

interface Props {
  diagnosis: DiagnosisResult;
}

/**
 * Dashboard 首屏「本月最关键动作」模块。
 * 基于规则诊断，告诉用户本月唯一优先动作、为什么是它、完成后影响。
 */
export function PriorityActionCard({ diagnosis }: Props) {
  const action = diagnosis.priorityAction;
  const status = STATUS_BADGE[diagnosis.statusLabel];
  const hasTarget =
    action.targetValue != null && action.targetValue > 0;

  return (
    <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-accent)]/30 bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between border-b border-[var(--color-line)] bg-[var(--color-accent-soft)]/40 px-[var(--space-card)] py-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-accent)] text-white">
            <Target className="h-3.5 w-3.5" />
          </span>
          <span className="text-sm font-medium text-[var(--color-ink)]">
            本月最关键动作
          </span>
        </div>
        <Badge variant={status.variant}>{status.text}</Badge>
      </div>

      <div className="p-[var(--space-card)]">
        <p className="font-display text-lg leading-snug text-[var(--color-ink)]">
          {action.title}
        </p>

        {hasTarget && (
          <div className="mt-3 flex items-center gap-3 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] px-3.5 py-2.5">
            <div className="flex-1">
              <p className="text-xs text-[var(--color-ink-faint)]">
                {action.currentValueLabel ?? "当前"}
              </p>
              <p className="text-sm font-medium tnum text-[var(--color-ink)]">
                {formatCurrency(action.currentValue ?? 0)}
              </p>
            </div>
            <ArrowRight className="h-4 w-4 text-[var(--color-ink-faint)]" />
            <div className="flex-1 text-right">
              <p className="text-xs text-[var(--color-ink-faint)]">
                {action.targetValueLabel ?? "目标"}
              </p>
              <p className="text-sm font-medium tnum text-[var(--color-accent-deep)]">
                {formatCurrency(action.targetValue ?? 0)}
              </p>
            </div>
          </div>
        )}

        <div className="mt-3 space-y-2">
          <ReasonRow text={action.reason} />
          <ReasonRow label="完成后影响" text={action.impact} highlight />
        </div>

        <div className="mt-3 rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)] px-3 py-2">
          <p className="text-xs leading-relaxed text-[var(--color-ink-soft)]">
            <span className="font-medium text-[var(--color-ink)]">当前瓶颈：</span>
            {diagnosis.bottleneck}
          </p>
        </div>
      </div>
    </section>
  );
}

function ReasonRow({
  label = "为什么是它",
  text,
  highlight,
}: {
  label?: string;
  text: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex gap-2">
      <HelpCircle
        className={cn(
          "mt-0.5 h-3.5 w-3.5 shrink-0",
          highlight ? "text-[var(--color-accent)]" : "text-[var(--color-ink-faint)]",
        )}
      />
      <p className="text-xs leading-relaxed text-[var(--color-ink-soft)]">
        <span className="text-[var(--color-ink-faint)]">{label}：</span>
        {text}
      </p>
    </div>
  );
}
