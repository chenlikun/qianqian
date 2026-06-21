import { requireUser } from "@/core/auth/session";
import {
  findActiveGoal,
  findJournals,
} from "@/features/wealth/repositories/wealth-repository";
import { JournalForm } from "@/features/wealth/components/journal-form";
import { JournalList } from "@/features/wealth/components/journal-list";
import { SiteHeader } from "@/shared/components/site-header";
import { SiteFooter } from "@/shared/components/site-footer";
import { WealthNav } from "@/features/wealth/components/wealth-nav";
import { EmptyState } from "@/shared/components/ui/empty-state";

export default async function JournalsPage() {
  const user = await requireUser();
  const goal = await findActiveGoal(user.id);

  if (!goal) {
    return (
      <>
        <SiteHeader />
        <WealthNav />
        <main className="flex-1">
          <div className="mx-auto max-w-3xl px-5 py-8">
            <EmptyState
              title="还没有财富目标"
              desc="创建目标后即可记录成功日记。"
              href="/#calculator"
              cta="创建财富目标"
            />
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const journals = await findJournals(goal.id);
  const today = new Date().toISOString().slice(0, 10);

  // 连续记录天数
  const streak = computeStreak(journals.map((j) => j.entry_date));

  return (
    <>
      <SiteHeader />
      <WealthNav />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-5 py-8">
          <div className="mb-6">
            <h1 className="font-display text-[var(--text-display)] text-[var(--color-ink)]">
              成功日记
            </h1>
            <p className="mt-1.5 text-sm text-[var(--color-ink-faint)]">
              记录每一件正向的财务行为，积攒信心，保持节奏。
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatCard label="连续记录" value={`${streak} 天`} />
            <StatCard label="总记录" value={`${journals.length} 条`} />
            <StatCard
              label="本周记录"
              value={`${countThisWeek(journals.map((j) => j.entry_date))} 条`}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <JournalForm goalId={goal.id} defaultDate={today} />
            <JournalList journals={journals} />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
      <p className="text-xs text-[var(--color-ink-faint)]">{label}</p>
      <p className="mt-1 font-display text-xl text-[var(--color-ink)] tnum">
        {value}
      </p>
    </div>
  );
}

function computeStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const set = new Set(dates);
  let streak = 0;
  const cursor = new Date();
  // 若今天没记，从昨天起算
  if (!set.has(cursor.toISOString().slice(0, 10))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (set.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function countThisWeek(dates: string[]): number {
  const now = new Date();
  const weekAgo = new Date(now);
  weekAgo.setDate(now.getDate() - 7);
  return dates.filter((d) => new Date(d) >= weekAgo).length;
}
