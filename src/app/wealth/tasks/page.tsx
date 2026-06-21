import { requireUser } from "@/core/auth/session";
import {
  findActiveGoal,
  findTasks,
} from "@/features/wealth/repositories/wealth-repository";
import { TaskList } from "@/features/wealth/components/task-list";
import { SiteHeader } from "@/shared/components/site-header";
import { SiteFooter } from "@/shared/components/site-footer";
import { WealthNav } from "@/features/wealth/components/wealth-nav";
import { EmptyState } from "@/shared/components/ui/empty-state";

export default async function TasksPage() {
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
              desc="创建目标后，AI 会为你生成月度行动任务。"
              href="/#calculator"
              cta="创建财富目标"
            />
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const tasks = await findTasks(goal.id);
  const completed = tasks.filter((t) => t.is_completed).length;

  return (
    <>
      <SiteHeader />
      <WealthNav />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-5 py-8">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h1 className="font-display text-[var(--text-display)] text-[var(--color-ink)]">
                行动任务
              </h1>
              <p className="mt-1.5 text-sm text-[var(--color-ink-faint)]">
                AI 根据目标与复盘生成，完成后勾选，保持节奏。
              </p>
            </div>
            {tasks.length > 0 && (
              <span className="text-sm text-[var(--color-ink-soft)]">
                {completed}/{tasks.length} 完成
              </span>
            )}
          </div>

          {tasks.length === 0 ? (
            <EmptyState
              title="还没有行动任务"
              desc="保存目标或生成月度复盘后，这里会出现具体的行动建议。"
              href="/wealth/reports"
              cta="去生成复盘"
            />
          ) : (
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
              <TaskList tasks={tasks} />
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
