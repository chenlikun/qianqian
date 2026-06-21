import { requireUser } from "@/core/auth/session";
import {
  findActiveGoal,
  findLatestSnapshot,
  findReports,
} from "@/features/wealth/repositories/wealth-repository";
import { ReportView } from "@/features/wealth/components/report-view";
import { GenerateReviewButton } from "@/features/wealth/components/generate-review-button";
import { SiteHeader } from "@/shared/components/site-header";
import { SiteFooter } from "@/shared/components/site-footer";
import { WealthNav } from "@/features/wealth/components/wealth-nav";
import { EmptyState } from "@/shared/components/ui/empty-state";
import type { ReportType } from "@/core/supabase/database.types";

export default async function ReportsPage() {
  const user = await requireUser();
  const goal = await findActiveGoal(user.id);

  if (!goal) {
    return (
      <>
        <SiteHeader />
        <WealthNav />
        <main className="flex-1">
          <div className="mx-auto max-w-6xl px-5 py-8">
            <EmptyState
              title="还没有财富目标"
              desc="创建目标后，AI 会自动生成首次分析，每月还能生成复盘。"
              href="/#calculator"
              cta="创建财富目标"
            />
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const [reports, latestSnapshot] = await Promise.all([
    findReports(goal.id),
    findLatestSnapshot(goal.id),
  ]);

  const monthlyReports = reports.filter(
    (r) => r.report_type === "monthly_review",
  );
  const latestMonthly = monthlyReports[0] ?? null;

  // 判断是否能生成新的月度复盘：有快照 且 最新报告月份 != 当前月
  const currentMonth = new Date().toISOString().slice(0, 7);
  const lastReportMonth = latestMonthly
    ? latestMonthly.created_at.slice(0, 7)
    : null;
  const canGenerate = Boolean(latestSnapshot) && lastReportMonth !== currentMonth;

  return (
    <>
      <SiteHeader />
      <WealthNav />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-5 py-8">
          <div className="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h1 className="font-display text-[var(--text-display)] text-[var(--color-ink)]">
                AI 复盘
              </h1>
              <p className="mt-1.5 text-sm text-[var(--color-ink-faint)]">
                每月基于最新快照生成总结、诊断与下月行动建议。
              </p>
            </div>
            <GenerateReviewButton goalId={goal.id} disabled={!canGenerate} />
          </div>

          {!latestSnapshot ? (
            <EmptyState
              title="先填写一次财务快照"
              desc="有了本月财务数据，AI 才能生成本月复盘。"
              href="/wealth/snapshots"
              cta="去填写快照"
            />
          ) : latestMonthly ? (
            <ReportView report={latestMonthly} />
          ) : (
            <EmptyState
              title="还没有月度复盘"
              desc="点击右上角「生成月度复盘」，AI 会根据本月快照为你总结。"
              href="/wealth/snapshots"
              cta="先去更新快照"
            />
          )}

          {/* 历史报告列表 */}
          {reports.length > 1 && (
            <section className="mt-10">
              <h2 className="mb-3 font-display text-lg text-[var(--color-ink)]">
                历史报告
              </h2>
              <ul className="space-y-2">
                {reports
                  .filter((r) => r.id !== latestMonthly?.id)
                  .map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[var(--color-ink)]">
                          {r.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--color-ink-faint)]">
                          {new Date(r.created_at).toLocaleDateString("zh-CN")}
                        </p>
                      </div>
                      <ReportTypeBadge type={r.report_type} />
                    </li>
                  ))}
              </ul>
            </section>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

function ReportTypeBadge({ type }: { type: ReportType }) {
  const map: Record<ReportType, string> = {
    initial_analysis: "首次分析",
    monthly_review: "月度复盘",
    quarterly_review: "阶段诊断",
    journal_summary: "日记总结",
  };
  return (
    <span className="rounded-full bg-[var(--color-surface-muted)] px-2.5 py-0.5 text-xs text-[var(--color-ink-soft)]">
      {map[type]}
    </span>
  );
}
