"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Camera,
  FileText,
  BookHeart,
  ListChecks,
  Settings,
} from "lucide-react";
import { cn } from "@/shared/utils/cn";

const NAV_ITEMS = [
  { href: "/wealth/dashboard", label: "仪表盘", icon: LayoutDashboard },
  { href: "/wealth/snapshots", label: "财务快照", icon: Camera },
  { href: "/wealth/reports", label: "AI 复盘", icon: FileText },
  { href: "/wealth/journals", label: "成功日记", icon: BookHeart },
  { href: "/wealth/tasks", label: "行动任务", icon: ListChecks },
  { href: "/wealth/settings", label: "设置", icon: Settings },
];

export function WealthNav() {
  const pathname = usePathname();
  return (
    <nav className="sticky top-16 z-30 border-b border-[var(--color-line)] bg-[var(--color-canvas)]/85 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-5">
        <ul className="flex gap-1 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <li key={item.href} className="shrink-0">
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-sm transition-colors",
                    active
                      ? "bg-[var(--color-ink)] text-[var(--color-canvas)]"
                      : "text-[var(--color-ink-soft)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-ink)]",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
