import Link from "next/link";
import Image from "next/image";
import { LayoutDashboard } from "lucide-react";
import { cn } from "@/shared/utils/cn";
import { getCurrentUser, getProfile } from "@/core/auth/session";

interface SiteHeaderProps {
  className?: string;
}

/** 已登录用户的显示名：profile.display_name → 邮箱前缀 */
function resolveDisplayName(
  displayName: string | null,
  email: string | null,
): string {
  if (displayName && displayName.trim()) return displayName.trim();
  if (email) return email.split("@")[0];
  return "我";
}

/**
 * 站点顶栏。自己感知登录态，全站统一行为：
 * - 未登录：显示「目标测算」+「登录」
 * - 已登录：显示用户名 + 「我的仪表盘」入口
 *
 * 各页面无需手动传 authenticated prop。
 */
export async function SiteHeader({ className }: SiteHeaderProps) {
  const user = await getCurrentUser();
  const profile = user ? await getProfile() : null;
  const displayName = resolveDisplayName(
    profile?.display_name ?? null,
    profile?.email ?? user?.email ?? null,
  );

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-[var(--color-line)] bg-[var(--color-canvas)]/85 backdrop-blur-md",
        className,
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link
          href="/"
          className="flex items-center gap-2.5 group"
          aria-label="钱钱首页"
        >
          <Image
            src="/logo.png"
            alt="钱钱"
            width={36}
            height={36}
            priority
            className="h-9 w-9 rounded-[var(--radius-md)] object-cover transition-transform group-hover:scale-105"
          />
          <span className="font-display text-xl tracking-tight">钱钱</span>
        </Link>

        <nav className="flex items-center gap-2">
          {user ? (
            <>
              <span className="hidden text-sm text-[var(--color-ink-soft)] sm:inline">
                {displayName}
              </span>
              <Link
                href="/wealth/dashboard"
                className="flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-ink)] px-4 py-2 text-sm font-medium text-[var(--color-canvas)] transition-colors hover:bg-[var(--color-accent-deep)]"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                我的仪表盘
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/#calculator"
                className="hidden rounded-[var(--radius-sm)] px-3 py-2 text-sm text-[var(--color-ink-soft)] transition-colors hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-ink)] sm:block"
              >
                目标测算
              </Link>
              <Link
                href="/auth/login"
                className="rounded-[var(--radius-md)] bg-[var(--color-ink)] px-4 py-2 text-sm font-medium text-[var(--color-canvas)] transition-colors hover:bg-[var(--color-accent-deep)]"
              >
                登录
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
