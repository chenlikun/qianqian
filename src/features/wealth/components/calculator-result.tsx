"use client";

import {
  Target,
  TrendingUp,
  CalendarClock,
  Wallet,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import type { CalculatorResult } from "@/features/wealth/schemas/calculator";
import type { CalculatorInput } from "@/features/wealth/schemas/calculator";
import { generateScenarioPaths, type ScenarioPath } from "@/features/wealth/calculators/scenarios";
import { Button } from "@/shared/components/ui/button";
import { Progress } from "@/shared/components/ui/progress";
import { Badge } from "@/shared/components/ui/badge";
import { DisclaimerNote } from "@/shared/components/site-footer";
import {
  formatCurrency,
  formatCurrencyCompact,
  formatDuration,
  formatPercent,
} from "@/shared/utils/format";
import { RISK_LEVEL_LABEL } from "@/shared/constants/wealth";

interface Props {
  result: CalculatorResult;
  input: CalculatorInput;
  onSave?: () => void;
}

export function CalculatorResultCard({ result, input, onSave }: Props) {
  const completionPct = result.targetCompletionRate;
  const reached = result.canReachAtTargetDate;
  const monthsLabel =
    result.projectedMonthsToGoal > 0
      ? formatDuration(result.projectedMonthsToGoal)
      : "按当前路径 50 年内难以达成";
  // 情景对比路径：纯函数，基于 input 派生，render 期间计算成本可忽略
  const scenarios = generateScenarioPaths(input);

  return (
    <div className="animate-fade-up space-y-4">
      {/* 头部：完成率主视觉 */}
      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
        <div className="border-b border-[var(--color-line)] bg-[var(--color-surface-muted)] px-[var(--space-card)] py-4">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-widest text-[var(--color-ink-faint)]">
              目标完成率
            </span>
            <Badge variant={reached ? "positive" : "warning"}>
              {reached ? "按期可达" : "存在缺口"}
            </Badge>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-4xl text-[var(--color-ink)] tnum">
              {formatPercent(completionPct)}
            </span>
            <span className="text-sm text-[var(--color-ink-faint)]">
              目标 {formatCurrencyCompact(input.targetAmount)}
            </span>
          </div>
          <Progress
            value={completionPct}
            tone={reached ? "accent" : "ink"}
            className="mt-3 h-1.5"
          />
        </div>

        <div className="grid grid-cols-2 divide-x divide-[var(--color-line)]">
          <Metric
            icon={<Target className="h-4 w-4" />}
            label="剩余缺口"
            value={formatCurrencyCompact(result.remainingGap)}
          />
          <Metric
            icon={<TrendingUp className="h-4 w-4" />}
            label="到期预计资产"
            value={formatCurrencyCompact(result.projectedAmountAtTargetDate)}
            sub={reached ? "可达成目标" : `缺口 ${formatCurrencyCompact(result.targetGapAtTargetDate)}`}
            tone={reached ? "positive" : "warning"}
          />
        </div>
      </div>

      {/* 关键洞察 */}
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
        <h3 className="mb-3 text-xs uppercase tracking-widest text-[var(--color-ink-faint)]">
          关键洞察
        </h3>
        <div className="space-y-3">
          <InsightRow
            icon={<CalendarClock className="h-4 w-4" />}
            label="按当前路径预计达成"
            value={monthsLabel}
          />
          <InsightRow
            icon={<Wallet className="h-4 w-4" />}
            label="按期达成所需每月投入"
            value={formatCurrency(result.requiredMonthlyContribution)}
          />
          <InsightRow
            icon={<AlertTriangle className="h-4 w-4" />}
            label="当前每月投入缺口"
            value={formatCurrency(result.monthlyGap)}
            tone={result.monthlyGap > 0 ? "danger" : "positive"}
          />
        </div>
      </div>

      {/* 诊断文案：克制、合规 */}
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
        <p className="text-sm leading-relaxed text-[var(--color-ink-soft)]">
          {result.monthlyGap > 0 ? (
            <>
              你当前离目标还有约{" "}
              <strong className="text-[var(--color-ink)]">
                {formatCurrencyCompact(result.remainingGap)}
              </strong>
              。按每月投入 {formatCurrency(input.monthlyContribution)}、年化{" "}
              {formatPercent(input.expectedAnnualReturn, 0)} 测算，{monthsLabel}
              。若希望 {input.targetYears} 年内达成，需把每月投入提升到约{" "}
              <strong className="text-[var(--color-accent-deep)]">
                {formatCurrency(result.requiredMonthlyContribution)}
              </strong>
              ，每月缺口 {formatCurrency(result.monthlyGap)}。
            </>
          ) : (
            <>
              按当前每月投入与预期收益率，目标在 {input.targetYears} 年内{" "}
              <strong className="text-[var(--color-positive)]">预计可达成</strong>
              。保持纪律性投入，避免为追赶收益盲目提高风险。
            </>
          )}
        </p>
      </div>

      {scenarios.length > 0 && <ScenarioPathsBlock scenarios={scenarios} />}

      <DisclaimerNote />

      {onSave && (
        <Button size="lg" variant="accent" className="w-full" onClick={onSave}>
          保存目标，持续追踪进度
          <ArrowRight className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  tone?: "positive" | "warning";
}) {
  return (
    <div className="px-[var(--space-card)] py-4">
      <div className="flex items-center gap-1.5 text-[var(--color-ink-faint)]">
        {icon}
        <span className="text-xs">{label}</span>
      </div>
      <p
        className={`mt-1 font-display text-xl tnum ${
          tone === "positive"
            ? "text-[var(--color-positive)]"
            : tone === "warning"
              ? "text-[var(--color-warning)]"
              : "text-[var(--color-ink)]"
        }`}
      >
        {value}
      </p>
      {sub && (
        <p className="mt-0.5 text-xs text-[var(--color-ink-faint)]">{sub}</p>
      )}
    </div>
  );
}

function InsightRow({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone?: "danger" | "positive";
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-sm text-[var(--color-ink-soft)]">
        <span className="text-[var(--color-ink-faint)]">{icon}</span>
        {label}
      </div>
      <span
        className={`text-sm font-medium tnum ${
          tone === "danger"
            ? "text-[var(--color-danger)]"
            : tone === "positive"
              ? "text-[var(--color-positive)]"
              : "text-[var(--color-ink)]"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

/** 调整路径区块：把「我做不到」变成「我可以选择」 */
function ScenarioPathsBlock({ scenarios }: { scenarios: ScenarioPath[] }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
      <h3 className="text-xs uppercase tracking-widest text-[var(--color-ink-faint)]">
        调整路径
      </h3>
      <p className="mb-3 mt-1 text-sm text-[var(--color-ink-soft)]">
        目标不是单一答案。以下几条路径任选其一，都能让你更稳地靠近目标。
      </p>
      <div className="space-y-2.5">
        {scenarios.map((path) => (
          <ScenarioRow key={path.kind} path={path} />
        ))}
      </div>
    </div>
  );
}

function ScenarioRow({ path }: { path: ScenarioPath }) {
  const monthsLabel =
    path.projectedMonths > 0
      ? formatDuration(path.projectedMonths)
      : "50 年内难达成";
  const gapLabel =
    path.adjustedResult.targetGapAtTargetDate > 0
      ? formatCurrencyCompact(path.adjustedResult.targetGapAtTargetDate)
      : "无缺口";

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface-muted)]/40 px-3.5 py-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-[var(--color-ink)]">
          {path.title}
        </span>
        <Badge variant={path.canReachOnTime ? "positive" : "warning"}>
          {path.canReachOnTime ? "可按期达成" : "仍存在缺口"}
        </Badge>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <div>
          <p className="text-xs text-[var(--color-ink-faint)]">预计达成</p>
          <p className="text-sm font-medium tnum text-[var(--color-ink)]">
            {monthsLabel}
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--color-ink-faint)]">到期资产</p>
          <p className="text-sm font-medium tnum text-[var(--color-ink)]">
            {formatCurrencyCompact(path.adjustedResult.projectedAmountAtTargetDate)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--color-ink-faint)]">到期缺口</p>
          <p
            className={`text-sm font-medium tnum ${
              path.adjustedResult.targetGapAtTargetDate > 0
                ? "text-[var(--color-warning)]"
                : "text-[var(--color-positive)]"
            }`}
          >
            {gapLabel}
          </p>
        </div>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-soft)]">
        {path.note}
      </p>
    </div>
  );
}

// 风险偏好标签在结果中也可展示，避免 unused import
export function RiskBadge({ level }: { level: keyof typeof RISK_LEVEL_LABEL }) {
  return <Badge variant="neutral">{RISK_LEVEL_LABEL[level]}</Badge>;
}
