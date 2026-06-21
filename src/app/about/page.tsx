import { ShieldCheck, Lock, EyeOff, FileText } from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { SiteFooter } from "@/shared/components/site-footer";
import { DISCLAIMER } from "@/shared/constants/wealth";

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-2xl px-5 py-16">
          <h1 className="font-display text-[var(--text-display)] text-[var(--color-ink)]">
            关于钱钱
          </h1>
          <p className="mt-4 text-[var(--text-body)] leading-relaxed text-[var(--color-ink-soft)]">
            钱钱是一个 AI 财富目标教练。它不是记账工具，也不是投资交易工具，
            而是帮你把「我想攒多少钱」这类模糊目标，转化为可测算的进度、
            可追踪的差距、可执行的月度行动。
          </p>

          <div className="mt-10 grid gap-4">
            <Feature
              icon={<FileText className="h-5 w-5" />}
              title="目标测算"
              desc="输入目标和现状，立即看清完成率、缺口、按当前路径多久达成。"
            />
            <Feature
              icon={<ShieldCheck className="h-5 w-5" />}
              title="AI 复盘"
              desc="每月更新数据，AI 总结表现、诊断瓶颈、给出下月行动建议。"
            />
            <Feature
              icon={<Lock className="h-5 w-5" />}
              title="合规克制"
              desc="不推荐具体产品，不承诺收益。文案克制，不制造焦虑。"
            />
          </div>

          <section id="privacy" className="mt-12 scroll-mt-24">
            <div className="flex items-center gap-2">
              <EyeOff className="h-5 w-5 text-[var(--color-accent-deep)]" />
              <h2 className="font-display text-xl text-[var(--color-ink)]">
                隐私说明
              </h2>
            </div>
            <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">
              <li>· 不采集银行卡号、证券账户、交易流水、身份证号、精确工资。</li>
              <li>· 仅存储你主动输入的汇总财务数据（总资产、总负债、月收支等）。</li>
              <li>· 调用 AI 时只传脱敏的财务汇总数据，不传邮箱、姓名等身份信息。</li>
              <li>· 数据通过 Supabase 行级安全（RLS）隔离，你只能访问自己的数据。</li>
              <li>· 可随时在设置中删除目标及关联的全部数据。</li>
            </ul>
          </section>

          <p className="mt-10 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] p-4 text-xs leading-relaxed text-[var(--color-ink-faint)]">
            {DISCLAIMER}
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

function Feature({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex gap-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-accent-soft)] text-[var(--color-accent-deep)]">
        {icon}
      </span>
      <div>
        <h3 className="font-display text-base text-[var(--color-ink)]">
          {title}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-faint)]">
          {desc}
        </p>
      </div>
    </div>
  );
}
