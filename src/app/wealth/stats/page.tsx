import { requireUser } from "@/core/auth/session";
import { createServiceClient } from "@/core/supabase/server";
import { SiteHeader } from "@/shared/components/site-header";
import { SiteFooter } from "@/shared/components/site-footer";
import {
  FUNNEL_ORDER,
  EVENT_LABEL,
  type WealthEventName,
} from "@/core/analytics/events";
import { Card } from "@/shared/components/ui/card";

interface EventCount {
  event_name: WealthEventName;
  count: number;
}

interface RecentEvent {
  id: string;
  event_name: WealthEventName;
  created_at: string;
  user_id: string | null;
}

async function getEventCounts(since: Date): Promise<Map<WealthEventName, number>> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("events")
    .select("event_name")
    .gte("created_at", since.toISOString());

  const counts = new Map<WealthEventName, number>();
  if (error || !data) return counts;
  for (const row of data as { event_name: string }[]) {
    const name = row.event_name as WealthEventName;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return counts;
}

async function getRecentEvents(): Promise<RecentEvent[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("events")
    .select("id, event_name, created_at, user_id")
    .order("created_at", { ascending: false })
    .limit(15);

  if (error || !data) return [];
  return data as RecentEvent[];
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

export default async function StatsPage() {
  await requireUser();

  const [todayCounts, weekCounts, monthCounts, recent] = await Promise.all([
    getEventCounts(daysAgo(1)),
    getEventCounts(daysAgo(7)),
    getEventCounts(daysAgo(30)),
    getRecentEvents(),
  ]);

  const totalToday = Array.from(todayCounts.values()).reduce((a, b) => a + b, 0);

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-4xl px-5 py-8">
          <div className="mb-6">
            <h1 className="font-display text-[var(--text-display)] text-[var(--color-ink)]">
              使用统计
            </h1>
            <p className="mt-1.5 text-sm text-[var(--color-ink-faint)]">
              用户行为漏斗与事件记录。今日 {totalToday} 次行为。
            </p>
          </div>

          {/* 漏斗表 */}
          <Card className="mb-6 p-[var(--space-card)]">
            <h2 className="mb-4 font-display text-lg text-[var(--color-ink)]">
              核心漏斗
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-line)] text-left text-xs text-[var(--color-ink-faint)]">
                    <th className="pb-2 pr-4 font-medium">事件</th>
                    <th className="pb-2 pr-4 text-right font-medium">今日</th>
                    <th className="pb-2 pr-4 text-right font-medium">本周</th>
                    <th className="pb-2 text-right font-medium">本月</th>
                  </tr>
                </thead>
                <tbody>
                  {FUNNEL_ORDER.map((name, idx) => {
                    const today = todayCounts.get(name) ?? 0;
                    const week = weekCounts.get(name) ?? 0;
                    const month = monthCounts.get(name) ?? 0;
                    const prevToday =
                      idx > 0
                        ? (todayCounts.get(FUNNEL_ORDER[idx - 1]) ?? 0)
                        : 0;
                    const rate =
                      prevToday > 0 ? Math.round((today / prevToday) * 100) : null;
                    return (
                      <tr
                        key={name}
                        className="border-b border-[var(--color-line)] last:border-0"
                      >
                        <td className="py-2.5 pr-4">
                          <span className="text-[var(--color-ink)]">
                            {EVENT_LABEL[name]}
                          </span>
                          {rate !== null && today > 0 && (
                            <span className="ml-2 text-xs text-[var(--color-ink-faint)]">
                              转化 {rate}%
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-4 text-right tnum text-[var(--color-accent-deep)]">
                          {today}
                        </td>
                        <td className="py-2.5 pr-4 text-right tnum text-[var(--color-ink-soft)]">
                          {week}
                        </td>
                        <td className="py-2.5 text-right tnum text-[var(--color-ink-soft)]">
                          {month}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* 最近事件 */}
          <Card className="p-[var(--space-card)]">
            <h2 className="mb-4 font-display text-lg text-[var(--color-ink)]">
              最近事件
            </h2>
            {recent.length === 0 ? (
              <p className="text-sm text-[var(--color-ink-faint)]">
                暂无事件记录。
              </p>
            ) : (
              <ul className="space-y-2">
                {recent.map((e) => (
                  <li
                    key={e.id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="font-medium text-[var(--color-ink)]">
                      {EVENT_LABEL[e.event_name] ?? e.event_name}
                    </span>
                    <span className="text-xs text-[var(--color-ink-faint)] tnum">
                      {new Date(e.created_at).toLocaleString("zh-CN")}
                      {e.user_id && ` · ${e.user_id.slice(0, 8)}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
