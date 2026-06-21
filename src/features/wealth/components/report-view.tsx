import { Sparkles, Lightbulb, ListChecks, ShieldAlert } from "lucide-react";
import type { WealthAiReport } from "@/core/supabase/database.types";
import { Badge } from "@/shared/components/ui/badge";
import { DISCLAIMER } from "@/shared/constants/wealth";

interface Props {
  report: WealthAiReport;
  showDisclaimer?: boolean;
}

export function ReportView({ report, showDisclaimer = true }: Props) {
  return (
    <article className="space-y-4">
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-accent-soft)] text-[var(--color-accent-deep)]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-xl text-[var(--color-ink)]">
                {report.title}
              </h2>
              <p className="text-xs text-[var(--color-ink-faint)]">
                {new Date(report.created_at).toLocaleDateString("zh-CN")}
                {report.model_name && report.model_name !== "local-fallback"
                  ? ` · ${report.model_name}`
                  : " · 本地规则生成"}
              </p>
            </div>
          </div>
        </div>

        <p className="mt-4 text-[0.95rem] leading-relaxed text-[var(--color-ink)]">
          {report.summary}
        </p>

        {report.diagnosis && (
          <div className="mt-4 rounded-[var(--radius-md)] border-l-2 border-[var(--color-accent)] bg-[var(--color-surface-muted)] py-3 pl-4 pr-3">
            <p className="text-sm leading-relaxed text-[var(--color-ink-soft)]">
              <span className="font-medium text-[var(--color-ink)]">诊断：</span>
              {report.diagnosis}
            </p>
          </div>
        )}
      </div>

      {report.suggestions.length > 0 && (
        <Section icon={<Lightbulb className="h-4 w-4" />} title="建议">
          <ul className="space-y-2">
            {report.suggestions.map((s, i) => (
              <li
                key={i}
                className="flex gap-2.5 text-sm leading-relaxed text-[var(--color-ink-soft)]"
              >
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--color-accent)]" />
                {s}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {report.action_items.length > 0 && (
        <Section icon={<ListChecks className="h-4 w-4" />} title="行动任务">
          <ul className="space-y-2">
            {report.action_items.map((item, i) => (
              <li
                key={i}
                className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface)] px-3.5 py-2.5"
              >
                <Badge variant="neutral" className="shrink-0">
                  {actionTypeLabel(item.type)}
                </Badge>
                <span className="text-sm text-[var(--color-ink)]">
                  {item.title}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {report.risk_notes && (
        <div className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-warning)]/25 bg-[oklch(96%_0.03_75)] p-3.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-warning)]" />
          <p className="text-xs leading-relaxed text-[var(--color-ink-soft)]">
            {report.risk_notes}
          </p>
        </div>
      )}

      {showDisclaimer && (
        <p className="text-center text-xs text-[var(--color-ink-faint)]">
          {DISCLAIMER}
        </p>
      )}
    </article>
  );
}

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
      <div className="mb-3 flex items-center gap-2 text-[var(--color-accent-deep)]">
        {icon}
        <h3 className="text-sm font-medium text-[var(--color-ink)]">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function actionTypeLabel(type: string): string {
  const map: Record<string, string> = {
    saving: "储蓄",
    expense_control: "支出",
    income_growth: "收入",
    investment_discipline: "投资",
    learning: "学习",
    review: "复盘",
  };
  return map[type] ?? type;
}
