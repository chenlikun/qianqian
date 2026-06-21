import Link from "next/link";
import { ArrowDown, ShieldCheck, LineChart, Sparkles } from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { SiteFooter } from "@/shared/components/site-footer";
import { CalculatorForm } from "@/features/wealth/components/calculator-form";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="mx-auto max-w-6xl px-5 pb-10 pt-16 sm:pt-20">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] px-3 py-1 text-xs text-[var(--color-ink-faint)]">
                <Sparkles className="h-3 w-3 text-[var(--color-accent)]" />
                AI 财富目标教练 · 把模糊目标变成可执行计划
              </span>
              <h1 className="mt-5 font-display text-[var(--text-hero)] leading-[1.1] tracking-tight text-[var(--color-ink)]">
                把你的财富目标
                <br />
                变成可执行的计划
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-[var(--text-body)] leading-relaxed text-[var(--color-ink-soft)]">
                输入你的财富目标和当前财务情况，立即看清：你现在离目标多远、
                按当前路径多久能达成、最大瓶颈是什么、下个月该做什么。
              </p>
              <div className="mt-7 flex items-center justify-center gap-3">
                <Link
                  href="#calculator"
                  className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-ink)] px-6 text-sm font-medium text-[var(--color-canvas)] transition-colors hover:bg-[var(--color-accent-deep)]"
                >
                  立即测算
                  <ArrowDown className="h-4 w-4" />
                </Link>
                <Link
                  href="/about"
                  className="inline-flex h-11 items-center rounded-[var(--radius-md)] border border-[var(--color-line-strong)] px-6 text-sm font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-ink)]"
                >
                  了解产品
                </Link>
              </div>
            </div>

            {/* 信任条 */}
            <div className="mx-auto mt-12 grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3">
              <TrustItem
                icon={<ShieldCheck className="h-4 w-4" />}
                title="不采集明细"
                desc="只问汇总数据，不要银行账号、交易流水或身份证。"
              />
              <TrustItem
                icon={<LineChart className="h-4 w-4" />}
                title="透明测算"
                desc="复利公式可解释，不承诺收益，不推荐具体产品。"
              />
              <TrustItem
                icon={<Sparkles className="h-4 w-4" />}
                title="AI 月度复盘"
                desc="每月更新一次，看清进度变化与下月行动。"
              />
            </div>
          </div>
        </section>

        {/* 测算区 */}
        <section
          id="calculator"
          className="scroll-mt-20 border-t border-[var(--color-line)] bg-[var(--color-surface-muted)]/40"
        >
          <div className="mx-auto max-w-6xl px-5 py-14">
            <div className="mb-8 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-display text-[var(--text-display)] text-[var(--color-ink)]">
                  财富目标测算
                </h2>
                <p className="mt-1 text-sm text-[var(--color-ink-faint)]">
                  数据仅存在你的浏览器，刷新不丢失。
                </p>
              </div>
            </div>
            <CalculatorForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function TrustItem({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
      <div className="flex items-center gap-2 text-[var(--color-accent-deep)]">
        {icon}
        <span className="text-sm font-medium text-[var(--color-ink)]">
          {title}
        </span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-ink-faint)]">
        {desc}
      </p>
    </div>
  );
}
