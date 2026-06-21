import { requireUser } from "@/core/auth/session";
import { findActiveGoal } from "@/features/wealth/repositories/wealth-repository";
import { SaveGoalForm } from "@/features/wealth/components/save-goal-form";
import { SiteHeader } from "@/shared/components/site-header";
import { SiteFooter } from "@/shared/components/site-footer";

export default async function SaveGoalPage() {
  const user = await requireUser();
  const existingGoal = await findActiveGoal(user.id);

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 items-start justify-center px-5 py-14">
        <div className="w-full max-w-lg">
          <div className="mb-6">
            <h1 className="font-display text-[var(--text-display)] text-[var(--color-ink)]">
              {existingGoal ? "更新你的财富目标" : "命名并保存你的目标"}
            </h1>
            <p className="mt-2 text-sm text-[var(--color-ink-faint)]">
              {existingGoal
                ? `你已有目标「${existingGoal.name}」，本次将用新的测算参数覆盖它，历史快照和报告保留。`
                : "为目标取个名字，写下它的意义，保存后即可进入仪表盘持续追踪。"}
            </p>
          </div>
          <SaveGoalForm existingName={existingGoal?.name ?? null} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
