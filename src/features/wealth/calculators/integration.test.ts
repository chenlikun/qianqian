import { describe, it, expect } from "vitest";
import { calculateWealth } from "./wealth";
import { fallbackInitialAnalysis } from "../services/fallback";
import { fallbackMonthlyReview } from "../services/fallback";
import { diagnoseWealthState } from "./diagnosis";

// 端到端集成：测算 → fallback 报告生成（模拟 AI 未配置场景）
describe("测算 → fallback 报告 集成", () => {
  it("完整链路产出合规报告", () => {
    const result = calculateWealth({
      targetAmount: 10_000_000,
      targetYears: 15,
      currentNetWorth: 1_000_000,
      monthlyContribution: 20_000,
      expectedAnnualReturn: 0.06,
      riskLevel: "balanced",
    });

    const report = fallbackInitialAnalysis("赚到1000万", result, 20_000);

    // 结构完整
    expect(report.title).toContain("赚到1000万");
    expect(report.summary).toBeTruthy();
    expect(report.diagnosis).toBeTruthy();
    expect(report.suggestions.length).toBeGreaterThanOrEqual(3);
    expect(report.action_items.length).toBe(3);
    expect(report.risk_notes).toContain("不构成投资建议");

    // 合规：不含禁止词
    const allText = [report.title, report.summary, report.diagnosis, report.risk_notes, ...report.suggestions].join("");
    expect(allText).not.toMatch(/稳赚|保本|必涨|推荐买入/);
  });

  it("月度复盘 fallback 结构正确", () => {
    const snapshot = {
      net_worth: 1_030_000,
      monthly_contribution: 20_000,
      snapshot_month: "2026-06-01",
      monthly_income: 60_000,
      monthly_expense: 35_000,
      total_assets: 1_200_000,
      total_liabilities: 170_000,
      monthly_surplus: 25_000,
      emergency_fund: 140_000,
    } as never;
    const result = calculateWealth({
      targetAmount: 10_000_000,
      targetYears: 15,
      currentNetWorth: 1_030_000,
      monthlyContribution: 20_000,
      expectedAnnualReturn: 0.06,
      riskLevel: "balanced",
    });
    const diagnosis = diagnoseWealthState({
      goal: {
        target_amount: 10_000_000,
        monthly_contribution: 20_000,
        expected_annual_return: 0.06,
        target_date: "2041-06-01",
      } as never,
      snapshot,
      metrics: {
        netWorth: 1_030_000,
        monthlySurplus: 25_000,
        savingsRate: 0.42,
        debtRatio: 0.14,
        emergencyFundMonths: 4,
      },
      result,
    });
    const report = fallbackMonthlyReview(
      { name: "目标", target_amount: 10_000_000 },
      snapshot,
      null,
      {
        netWorthChange: 30_000,
        savingsRate: 0.4,
        monthlyRequiredContribution: 26_500,
        monthlyGap: 6_500,
      },
      diagnosis,
      [],
    );
    expect(report.title).toContain("2026-06");
    expect(report.action_items.length).toBe(3);
    expect(report.risk_notes).toBeTruthy();
    // fallback 围绕诊断展开
    expect(report.diagnosis).toContain(diagnosis.priorityAction.title);
  });
});
