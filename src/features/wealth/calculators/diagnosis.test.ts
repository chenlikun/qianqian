import { describe, it, expect } from "vitest";
import { diagnoseWealthState } from "./diagnosis";
import type { CalculatorResult } from "@/features/wealth/schemas/calculator";
import type { SnapshotMetrics } from "./wealth";
import type {
  WealthGoal,
  WealthFinancialSnapshot,
} from "@/core/supabase/database.types";

const baseGoal = {
  target_amount: 10_000_000,
  monthly_contribution: 20_000,
  expected_annual_return: 0.06,
  target_date: "2041-06-20",
} as Pick<WealthGoal, "target_amount" | "monthly_contribution" | "expected_annual_return" | "target_date">;

function makeResult(over: Partial<CalculatorResult> = {}): CalculatorResult {
  return {
    targetCompletionRate: 0.1,
    remainingGap: 9_000_000,
    projectedAmountAtTargetDate: 8_130_000,
    targetGapAtTargetDate: 1_870_000,
    requiredMonthlyContribution: 26_500,
    monthlyGap: 6_500,
    totalMonths: 180,
    projectedMonthsToGoal: 216,
    monthlyReturnRate: 0.0049,
    canReachAtTargetDate: false,
    ...over,
  };
}

function makeMetrics(over: Partial<SnapshotMetrics> = {}): SnapshotMetrics {
  return {
    netWorth: 1_000_000,
    monthlySurplus: 25_000,
    savingsRate: 0.42,
    debtRatio: 0.17,
    emergencyFundMonths: 4,
    ...over,
  };
}

function makeSnapshot(over: Partial<WealthFinancialSnapshot> = {}): WealthFinancialSnapshot {
  return {
    id: "s1",
    user_id: "u1",
    goal_id: "g1",
    snapshot_month: "2026-06-01",
    total_assets: 1_200_000,
    total_liabilities: 200_000,
    net_worth: 1_000_000,
    monthly_income: 60_000,
    monthly_expense: 35_000,
    monthly_surplus: 25_000,
    monthly_contribution: 20_000,
    emergency_fund: 140_000,
    investment_assets: 800_000,
    line_items: [],
    notes: null,
    created_at: "2026-06-01",
    updated_at: "2026-06-01",
    ...over,
  };
}

describe("diagnoseWealthState", () => {
  it("无快照 → 数据不足", () => {
    const d = diagnoseWealthState({
      goal: baseGoal,
      snapshot: null,
      metrics: null,
      result: makeResult(),
    });
    expect(d.type).toBe("data_insufficient");
    expect(d.statusLabel).toBe("data_needed");
  });

  it("接近目标（完成率 >= 80%）→ 接近目标，保持投入", () => {
    const d = diagnoseWealthState({
      goal: baseGoal,
      snapshot: makeSnapshot(),
      metrics: makeMetrics(),
      result: makeResult({ targetCompletionRate: 0.85, canReachAtTargetDate: true }),
    });
    expect(d.type).toBe("on_track");
    expect(d.statusLabel).toBe("near_goal");
    expect(d.priorityAction.taskType).toBe("saving");
  });

  it("应急金不足（< 3 个月）→ 优先补应急金", () => {
    const d = diagnoseWealthState({
      goal: baseGoal,
      snapshot: makeSnapshot({ monthly_expense: 35_000, emergency_fund: 42_000 }),
      metrics: makeMetrics({ emergencyFundMonths: 1.2 }),
      result: makeResult(),
    });
    expect(d.type).toBe("emergency_fund_low");
    expect(d.priorityAction.taskType).toBe("saving");
    expect(d.priorityAction.targetValue).toBe(35_000 * 3);
  });

  it("负债率偏高（> 50%）→ 优先还高息负债", () => {
    const d = diagnoseWealthState({
      goal: baseGoal,
      snapshot: makeSnapshot(),
      metrics: makeMetrics({ debtRatio: 0.65 }),
      result: makeResult(),
    });
    expect(d.type).toBe("debt_high");
    expect(d.priorityAction.taskType).toBe("expense_control");
  });

  it("现金流不足（储蓄率 < 20%）→ 优先提升投入/收入", () => {
    const d = diagnoseWealthState({
      goal: baseGoal,
      snapshot: makeSnapshot(),
      metrics: makeMetrics({ savingsRate: 0.1 }),
      result: makeResult({ monthlyGap: 6_500 }),
    });
    expect(d.type).toBe("cashflow_tight");
    expect(d.priorityAction.taskType).toBe("income_growth");
    expect(d.priorityAction.title).toContain("26500");
  });

  it("目标不可达（50 年内到不了）→ 重新评估", () => {
    const d = diagnoseWealthState({
      goal: baseGoal,
      snapshot: makeSnapshot(),
      metrics: makeMetrics(),
      result: makeResult({ canReachAtTargetDate: false, projectedMonthsToGoal: -1 }),
    });
    expect(d.type).toBe("goal_unreachable");
    expect(d.severity).toBe("danger");
  });

  it("路径健康（储蓄率/负债/应急金都好且可达）→ on_track", () => {
    const d = diagnoseWealthState({
      goal: baseGoal,
      snapshot: makeSnapshot(),
      metrics: makeMetrics({ savingsRate: 0.42, debtRatio: 0.17, emergencyFundMonths: 4 }),
      result: makeResult({ canReachAtTargetDate: true }),
    });
    expect(d.type).toBe("on_track");
    expect(d.statusLabel).toBe("normal");
  });

  it("诊断结果包含完整的优先动作字段（可验收任务用）", () => {
    const d = diagnoseWealthState({
      goal: baseGoal,
      snapshot: makeSnapshot(),
      metrics: makeMetrics({ savingsRate: 0.1 }),
      result: makeResult(),
    });
    const a = d.priorityAction;
    expect(a.title).toBeTruthy();
    expect(a.reason).toBeTruthy();
    expect(a.impact).toBeTruthy();
    expect(a.currentValueLabel).toBeTruthy();
    expect(a.targetValueLabel).toBeTruthy();
  });

  it("优先级：应急金不足优先于现金流不足", () => {
    // 同时应急金不足 + 现金流不足，应先报应急金
    const d = diagnoseWealthState({
      goal: baseGoal,
      snapshot: makeSnapshot(),
      metrics: makeMetrics({ savingsRate: 0.1, emergencyFundMonths: 0.5 }),
      result: makeResult(),
    });
    expect(d.type).toBe("emergency_fund_low");
  });
});
