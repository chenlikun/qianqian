import Link from "next/link";
import {
  Camera,
  FileText,
  BookHeart,
  ArrowRight,
  Target,
  TrendingUp,
  CalendarClock,
  Wallet,
  PlusCircle,
  Sparkles,
} from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { SiteFooter } from "@/shared/components/site-footer";
import { WealthNav } from "@/features/wealth/components/wealth-nav";
import { ReportView } from "@/features/wealth/components/report-view";
import { TaskList } from "@/features/wealth/components/task-list";
import { PriorityActionCard } from "@/features/wealth/components/priority-action-card";
import { loadDashboard } from "@/features/wealth/services/dashboard";
import { Progress } from "@/shared/components/ui/progress";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  formatCurrency,
  formatCurrencyCompact,
  formatDuration,
  formatPercent,
} from "@/shared/utils/format";
import { RISK_LEVEL_LABEL } from "@/shared/constants/wealth";
import type { WealthFinancialSnapshot } from "@/core/supabase/database.types";

export default async function DashboardPage() {
  const data = await loadDashboard();
  const { goal, snapshot, previousSnapshot, latestReport, hasMonthlyReport, tasks, result, diagnosis } = data;

  return (
    <>
      <SiteHeader />
      <WealthNav />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-5 py-8">
          {!goal ? (
            <EmptyGoal />
          ) : (
            <div className="space-y-6">
              {/* 目标进度头部 */}
              <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
                <div className="flex flex-col gap-4 p-[var(--space-card)] sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="accent">
                        {RISK_LEVEL_LABEL[goal.risk_level]}
                      </Badge>
                      <span className="text-xs text-[var(--color-ink-faint)]">
                        目标日期 {goal.target_date}
                      </span>
                    </div>
                    <h1 className="mt-2 font-display text-2xl text-[var(--color-ink)]">
                      {goal.name}
                    </h1>
                    {goal.motivation && (
                      <p className="mt-1 text-sm text-[var(--color-ink-faint)]">
                        {goal.motivation}
                      </p>
                    )}
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-[var(--color-ink-faint)]">
                      目标完成率
                    </p>
                    <p className="font-display text-4xl text-[var(--color-ink)] tnum">
                      {result
                        ? formatPercent(result.targetCompletionRate)
                        : "—"}
                    </p>
                  </div>
                </div>
                <div className="border-t border-[var(--color-line)] bg-[var(--color-surface-muted)] px-[var(--space-card)] py-3">
                  <Progress
                    value={result?.targetCompletionRate ?? 0}
                    tone="accent"
                    className="h-2"
                  />
                  <div className="mt-2 flex justify-between text-xs text-[var(--color-ink-faint)]">
                    <span>
                      当前净资产{" "}
                      <strong className="text-[var(--color-ink)] tnum">
                        {snapshot
                          ? formatCurrencyCompact(snapshot.net_worth)
                          : formatCurrencyCompact(goal.initial_net_worth)}
                      </strong>
                      {!snapshot && (
                        <span className="ml-1 text-[var(--color-ink-faint)]">
                          （目标设定时）
                        </span>
                      )}
                    </span>
                    <span>
                      目标{" "}
                      <strong className="text-[var(--color-ink)] tnum">
                        {formatCurrencyCompact(goal.target_amount)}
                      </strong>
                    </span>
                  </div>
                </div>
              </section>

              {/* 本月最关键动作（基于规则诊断） */}
              {diagnosis && <PriorityActionCard diagnosis={diagnosis} />}

              {/* 本月变化（对比上月快照） */}
              {snapshot && previousSnapshot && (
                <MonthlyChanges
                  current={snapshot}
                  previous={previousSnapshot}
                />
              )}

              {/* 关键指标 */}
              <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <KpiCard
                  icon={<Target className="h-4 w-4" />}
                  label="剩余缺口"
                  value={
                    result ? formatCurrencyCompact(result.remainingGap) : "—"
                  }
                />
                <KpiCard
                  icon={<CalendarClock className="h-4 w-4" />}
                  label="预计达成"
                  value={
                    result && result.projectedMonthsToGoal > 0
                      ? formatDuration(result.projectedMonthsToGoal)
                      : "—"
                  }
                  hint={result && !result.canReachAtTargetDate ? "存在缺口" : "按期可达"}
                  tone={result && !result.canReachAtTargetDate ? "warning" : "positive"}
                />
                <KpiCard
                  icon={<Wallet className="h-4 w-4" />}
                  label="每月所需投入"
                  value={
                    result
                      ? formatCurrency(result.requiredMonthlyContribution)
                      : "—"
                  }
                />
                <KpiCard
                  icon={<TrendingUp className="h-4 w-4" />}
                  label="每月缺口"
                  value={result ? formatCurrency(result.monthlyGap) : "—"}
                  tone={result && result.monthlyGap > 0 ? "warning" : "positive"}
                />
              </section>

              {/* 本月状态 + 快捷入口 */}
              <section className="grid gap-4 lg:grid-cols-3">
                <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
                  <h3 className="mb-3 text-sm font-medium text-[var(--color-ink)]">
                    本月状态
                  </h3>
                  {snapshot ? (
                    <div className="space-y-2.5 text-sm">
                      <Row
                        label="本月投入"
                        value={formatCurrency(snapshot.monthly_contribution)}
                      />
                      <Row
                        label="月结余"
                        value={formatCurrency(snapshot.monthly_surplus)}
                        tone={snapshot.monthly_surplus >= 0 ? "positive" : "danger"}
                      />
                      <Row
                        label="储蓄率"
                        value={
                          snapshot.monthly_income > 0
                            ? formatPercent(
                                snapshot.monthly_surplus / snapshot.monthly_income,
                              )
                            : "—"
                        }
                      />
                      <Row
                        label="应急金覆盖"
                        value={
                          snapshot.monthly_expense > 0
                            ? `${(
                                (snapshot.emergency_fund ?? 0) /
                                snapshot.monthly_expense
                              ).toFixed(1)} 个月`
                            : "—"
                        }
                      />
                    </div>
                  ) : (
                    <p className="text-sm text-[var(--color-ink-faint)]">
                      本月尚未更新财务数据。
                    </p>
                  )}
                  <Link
                    href="/wealth/snapshots"
                    className="mt-4 inline-flex items-center gap-1.5 text-sm text-[var(--color-accent-deep)] hover:underline"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    {snapshot ? "更新本月财务数据" : "填写首次财务快照"}
                  </Link>
                </div>

                <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
                  <h3 className="mb-3 text-sm font-medium text-[var(--color-ink)]">
                    快捷入口
                  </h3>
                  <div className="space-y-2">
                    <QuickLink
                      href="/wealth/snapshots"
                      icon={<Camera className="h-4 w-4" />}
                      label="更新财务快照"
                    />
                    <QuickLink
                      href="/wealth/reports"
                      icon={<FileText className="h-4 w-4" />}
                      label={hasMonthlyReport ? "查看 AI 复盘" : "生成月度复盘"}
                    />
                    <QuickLink
                      href="/wealth/journals"
                      icon={<BookHeart className="h-4 w-4" />}
                      label="写成功日记"
                    />
                  </div>
                </div>

                {/* 行动任务 */}
                <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
                  <h3 className="mb-3 text-sm font-medium text-[var(--color-ink)]">
                    本月行动任务
                  </h3>
                  {tasks.length > 0 ? (
                    <TaskList tasks={tasks} compact />
                  ) : (
                    <p className="text-sm text-[var(--color-ink-faint)]">
                      暂无任务，生成复盘后将自动产生下月行动建议。
                    </p>
                  )}
                </div>
              </section>

              {/* AI 提醒 / 首次分析 */}
              {latestReport && (
                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-display text-lg text-[var(--color-ink)]">
                      AI 目标分析
                    </h2>
                    <Link
                      href="/wealth/reports"
                      className="inline-flex items-center gap-1 text-sm text-[var(--color-accent-deep)] hover:underline"
                    >
                      查看全部 <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                  <ReportView report={latestReport} showDisclaimer={false} />
                </section>
              )}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

function EmptyGoal() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-accent-soft)]">
        <Sparkles className="h-6 w-6 text-[var(--color-accent-deep)]" />
      </div>
      <h2 className="font-display text-xl text-[var(--color-ink)]">
        还没有财富目标
      </h2>
      <p className="mt-2 text-sm text-[var(--color-ink-faint)]">
        去测算并保存你的第一个财富目标，开始持续追踪进度。
      </p>
      <Link
        href="/#calculator"
        className="mt-6 inline-flex h-12 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-accent)] px-7 text-[0.95rem] font-medium text-white shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--color-accent-deep)]"
      >
        <PlusCircle className="h-4 w-4" />
        创建财富目标
      </Link>
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  tone?: "positive" | "warning";
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)]">
      <div className="flex items-center gap-1.5 text-[var(--color-ink-faint)]">
        {icon}
        <span className="text-xs">{label}</span>
      </div>
      <p
        className={`mt-1.5 font-display text-xl tnum ${
          tone === "positive"
            ? "text-[var(--color-positive)]"
            : tone === "warning"
              ? "text-[var(--color-warning)]"
              : "text-[var(--color-ink)]"
        }`}
      >
        {value}
      </p>
      {hint && (
        <p className="mt-0.5 text-xs text-[var(--color-ink-faint)]">{hint}</p>
      )}
    </div>
  );
}

function Row({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "positive" | "danger";
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[var(--color-ink-faint)]">{label}</span>
      <span
        className={`tnum ${
          tone === "positive"
            ? "text-[var(--color-positive)]"
            : tone === "danger"
              ? "text-[var(--color-danger)]"
              : "text-[var(--color-ink)]"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function QuickLink({
  href,
  icon,
  label,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface-muted)] px-3 py-2.5 text-sm text-[var(--color-ink)] transition-colors hover:border-[var(--color-line-strong)] hover:bg-[var(--color-surface)]"
    >
      <span className="text-[var(--color-accent-deep)]">{icon}</span>
      {label}
      <ArrowRight className="ml-auto h-3.5 w-3.5 text-[var(--color-ink-faint)]" />
    </Link>
  );
}

/** 本月变化：对比上月快照，突出变好/变差 */
function MonthlyChanges({
  current,
  previous,
}: {
  current: WealthFinancialSnapshot;
  previous: WealthFinancialSnapshot;
}) {
  const netWorthChange = current.net_worth - previous.net_worth;
  const expenseChange = current.monthly_expense - previous.monthly_expense;
  const curSavingsRate =
    current.monthly_income > 0
      ? current.monthly_surplus / current.monthly_income
      : 0;
  const prevSavingsRate =
    previous.monthly_income > 0
      ? previous.monthly_surplus / previous.monthly_income
      : 0;
  const savingsRateChange = curSavingsRate - prevSavingsRate;

  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
      <h3 className="mb-3 text-sm font-medium text-[var(--color-ink)]">
        本月变化（对比上月）
      </h3>
      <div className="grid grid-cols-3 gap-3">
        <ChangeItem
          label="净资产"
          value={netWorthChange}
          format={(v) => formatCurrency(Math.abs(v))}
          higherIsBetter
        />
        <ChangeItem
          label="储蓄率"
          value={savingsRateChange}
          format={(v) => `${v > 0 ? "+" : ""}${(v * 100).toFixed(1)}%`}
          higherIsBetter
        />
        <ChangeItem
          label="月支出"
          value={expenseChange}
          format={(v) => formatCurrency(Math.abs(v))}
          higherIsBetter={false}
        />
      </div>
    </section>
  );
}

function ChangeItem({
  label,
  value,
  format,
  higherIsBetter,
}: {
  label: string;
  value: number;
  format: (v: number) => string;
  higherIsBetter: boolean;
}) {
  const isZero = Math.abs(value) < 0.005;
  const isGood = isZero
    ? null
    : higherIsBetter
      ? value > 0
      : value < 0;
  const arrow = isZero ? "—" : value > 0 ? "↑" : "↓";
  return (
    <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] p-3 text-center">
      <p className="text-xs text-[var(--color-ink-faint)]">{label}</p>
      <p
        className={`mt-1 text-sm font-medium tnum ${
          isGood === null
            ? "text-[var(--color-ink-soft)]"
            : isGood
              ? "text-[var(--color-positive)]"
              : "text-[var(--color-danger)]"
        }`}
      >
        {arrow} {isZero ? "" : format(value)}
      </p>
    </div>
  );
}
