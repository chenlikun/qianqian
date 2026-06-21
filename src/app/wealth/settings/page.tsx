import { requireUser, getProfile } from "@/core/auth/session";
import { findActiveGoal } from "@/features/wealth/repositories/wealth-repository";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { DeleteGoalButton } from "@/features/wealth/components/delete-goal-button";
import { SiteHeader } from "@/shared/components/site-header";
import { SiteFooter } from "@/shared/components/site-footer";
import { WealthNav } from "@/features/wealth/components/wealth-nav";
import { DISCLAIMER } from "@/shared/constants/wealth";

export default async function SettingsPage() {
  const user = await requireUser();
  const [profile, goal] = await Promise.all([getProfile(), findActiveGoal(user.id)]);

  return (
    <>
      <SiteHeader />
      <WealthNav />
      <main className="flex-1">
        <div className="mx-auto max-w-2xl px-5 py-8">
          <h1 className="mb-6 font-display text-[var(--text-display)] text-[var(--color-ink)]">
            设置
          </h1>

          <div className="space-y-4">
            {/* 账户信息 */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
              <h2 className="font-display text-lg text-[var(--color-ink)]">账户</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[var(--color-ink-faint)]">邮箱</dt>
                  <dd className="text-[var(--color-ink)]">{profile?.email ?? user.email}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--color-ink-faint)]">默认币种</dt>
                  <dd className="text-[var(--color-ink)]">
                    {profile?.currency ?? "CNY"}
                  </dd>
                </div>
              </dl>
              <div className="mt-4 border-t border-[var(--color-line)] pt-4">
                <SignOutButton />
              </div>
            </section>

            {/* 目标管理 */}
            {goal && (
              <section className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
                <h2 className="font-display text-lg text-[var(--color-ink)]">目标管理</h2>
                <p className="mt-2 text-sm text-[var(--color-ink-faint)]">
                  删除当前目标将一并清除其下所有财务快照、AI 报告与任务，不可恢复。
                </p>
                <div className="mt-4">
                  <DeleteGoalButton goalId={goal.id} goalName={goal.name} />
                </div>
              </section>
            )}

            {/* 隐私与免责 */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
              <h2 className="font-display text-lg text-[var(--color-ink)]">
                隐私与免责
              </h2>
              <ul className="mt-3 space-y-1.5 text-sm text-[var(--color-ink-soft)]">
                <li>· 不采集银行卡号、证券账户、交易流水、身份证号</li>
                <li>· 仅存储你输入的汇总财务数据，调用 AI 时不传身份信息</li>
                <li>· 可随时删除目标及关联数据</li>
              </ul>
              <p className="mt-4 rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)] p-3 text-xs leading-relaxed text-[var(--color-ink-faint)]">
                {DISCLAIMER}
              </p>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
