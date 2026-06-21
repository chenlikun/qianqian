import Link from "next/link";
import { DISCLAIMER } from "@/shared/constants/wealth";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--color-line)] bg-[var(--color-surface)]">
      <div className="mx-auto max-w-6xl px-5 py-10">
        <p className="mx-auto max-w-3xl text-center text-xs leading-relaxed text-[var(--color-ink-faint)]">
          {DISCLAIMER}
        </p>
        <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-[var(--color-line)] pt-6 text-xs text-[var(--color-ink-faint)] sm:flex-row">
          <span>钱钱 · AI 财富目标教练</span>
          <nav className="flex items-center gap-4">
            <Link href="/about" className="transition-colors hover:text-[var(--color-ink-soft)]">
              关于
            </Link>
            <Link href="/about#privacy" className="transition-colors hover:text-[var(--color-ink-soft)]">
              隐私说明
            </Link>
            <Link href="/wealth/settings" className="transition-colors hover:text-[var(--color-ink-soft)]">
              设置
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}

/** 报告/卡片内嵌的精简免责条 */
export function DisclaimerNote() {
  return (
    <p className="rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)] px-3 py-2 text-xs leading-relaxed text-[var(--color-ink-faint)]">
      {DISCLAIMER}
    </p>
  );
}
