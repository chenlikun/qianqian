import Link from "next/link";
import { requireUser } from "@/core/auth/session";
import {
  findActiveGoal,
  findSnapshots,
} from "@/features/wealth/repositories/wealth-repository";
import { SnapshotForm } from "@/features/wealth/components/snapshot-form";
import { SnapshotHistory } from "@/features/wealth/components/snapshot-history";
import { SiteHeader } from "@/shared/components/site-header";
import { SiteFooter } from "@/shared/components/site-footer";
import { WealthNav } from "@/features/wealth/components/wealth-nav";

export default async function SnapshotsPage() {
  const user = await requireUser();
  const goal = await findActiveGoal(user.id);
  const snapshots = goal ? await findSnapshots(goal.id) : [];

  return (
    <>
      <SiteHeader />
      <WealthNav />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-5 py-8">
          <div className="mb-6">
            <h1 className="font-display text-[var(--text-display)] text-[var(--color-ink)]">
              月度财务快照
            </h1>
            <p className="mt-1.5 text-sm text-[var(--color-ink-faint)]">
              每月更新一次汇总数据，系统据此重算进度并生成 AI 复盘。同一月份只保留一条，重复提交会覆盖。
            </p>
          </div>

          {!goal ? (
            <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-line-strong)] bg-[var(--color-surface)] p-10 text-center">
              <p className="text-sm text-[var(--color-ink-faint)]">
                请先创建财富目标。
              </p>
              <Link
                href="/#calculator"
                className="mt-3 inline-block text-sm text-[var(--color-accent-deep)] underline"
              >
                去创建目标
              </Link>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
              <SnapshotForm
                goalId={goal.id}
                defaultContribution={goal.monthly_contribution}
                defaultAssets={goal.initial_total_assets ?? goal.initial_net_worth}
                defaultLiabilities={goal.initial_total_liabilities ?? 0}
                latest={snapshots[snapshots.length - 1] ?? null}
              />
              <SnapshotHistory snapshots={snapshots} />
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
