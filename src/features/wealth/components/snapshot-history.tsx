"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { formatCurrency, formatCurrencyCompact, formatDate } from "@/shared/utils/format";
import type { WealthFinancialSnapshot } from "@/core/supabase/database.types";

interface Props {
  snapshots: WealthFinancialSnapshot[];
}

export function SnapshotHistory({ snapshots }: Props) {
  if (snapshots.length === 0) {
    return (
      <div className="flex h-full min-h-[200px] flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--color-line-strong)] bg-[var(--color-surface)] p-8 text-center">
        <p className="font-display text-base text-[var(--color-ink-soft)]">
          还没有财务快照
        </p>
        <p className="mt-1.5 text-sm text-[var(--color-ink-faint)]">
          填写第一次快照后，这里会展示净资产变化趋势。
        </p>
      </div>
    );
  }

  const chartData = snapshots.map((s) => ({
    month: formatDate(s.snapshot_month),
    netWorth: Math.round(s.net_worth),
  }));

  return (
    <div className="space-y-4">
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
        <h2 className="font-display text-lg text-[var(--color-ink)]">
          净资产趋势
        </h2>
        <p className="mt-1 text-xs text-[var(--color-ink-faint)]">
          共 {snapshots.length} 条记录
        </p>
        <div className="mt-4 h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
            >
              <defs>
                <linearGradient id="netWorthGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-accent)" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="var(--color-accent)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--color-line)"
                vertical={false}
              />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: "var(--color-ink-faint)" }}
                axisLine={{ stroke: "var(--color-line)" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--color-ink-faint)" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => formatCurrencyCompact(Number(v))}
                width={70}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "10px",
                  border: "1px solid var(--color-line)",
                  background: "var(--color-surface-raised)",
                  fontSize: "12px",
                }}
                labelStyle={{ color: "var(--color-ink-faint)" }}
                formatter={(v: number) => [formatCurrency(v), "净资产"]}
              />
              <Area
                type="monotone"
                dataKey="netWorth"
                stroke="var(--color-accent)"
                strokeWidth={2}
                fill="url(#netWorthGradient)"
                dot={{ r: 3, fill: "var(--color-accent)" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
        <h2 className="mb-3 font-display text-lg text-[var(--color-ink)]">
          历史记录
        </h2>
        <ul className="divide-y divide-[var(--color-line)]">
          {[...snapshots].reverse().map((s) => {
            const savingsRate =
              s.monthly_income > 0 ? s.monthly_surplus / s.monthly_income : 0;
            return (
              <li key={s.id} className="py-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[var(--color-ink)]">
                    {formatDate(s.snapshot_month)}
                  </span>
                  <span className="text-sm font-medium tnum text-[var(--color-ink)]">
                    {formatCurrency(s.net_worth)}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--color-ink-faint)]">
                  <span>结余 {formatCurrency(s.monthly_surplus)}</span>
                  <span>储蓄率 {(savingsRate * 100).toFixed(0)}%</span>
                  <span>投入 {formatCurrency(s.monthly_contribution)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
