import { describe, it, expect } from "vitest";
import {
  monthlyRateFromAnnual,
  projectFutureValue,
  requiredMonthlyContribution,
  monthsToReachGoal,
  calculateWealth,
  deriveSnapshotMetrics,
  diffSnapshots,
  sumLineItems,
} from "./wealth";
import { riskLevelFromReturn } from "@/shared/constants/wealth";
import type { CalculatorInput } from "../schemas/calculator";
import type { LineItem } from "@/shared/constants/wealth";

// 文档示例基准：目标1000万 / 15年 / 当前净资产100万 / 月投入2万 / 年化6%
const docExample: CalculatorInput = {
  targetAmount: 10_000_000,
  targetYears: 15,
  currentNetWorth: 1_000_000,
  monthlyContribution: 20_000,
  expectedAnnualReturn: 0.06,
  riskLevel: "balanced",
};

describe("monthlyRateFromAnnual", () => {
  it("6% 年化 → 约 0.4868% 月化", () => {
    const r = monthlyRateFromAnnual(0.06);
    expect(r).toBeCloseTo(0.004868, 5);
  });

  it("0 年化 → 0 月化", () => {
    expect(monthlyRateFromAnnual(0)).toBe(0);
  });

  it("-1 极端值 → 0（防 NaN）", () => {
    expect(monthlyRateFromAnnual(-1)).toBe(0);
  });
});

describe("projectFutureValue", () => {
  it("无收益时退化为线性累加", () => {
    const v = projectFutureValue(1_000_000, 20_000, 0, 180);
    // 100万 + 2万×180 = 460万
    expect(v).toBeCloseTo(4_600_000, 2);
  });

  it("有收益时按复利增长，15年6%约813万", () => {
    const r = monthlyRateFromAnnual(0.06);
    const v = projectFutureValue(1_000_000, 20_000, r, 180);
    // 严格月复利约 813 万
    expect(v).toBeGreaterThan(8_100_000);
    expect(v).toBeLessThan(8_200_000);
  });
});

describe("requiredMonthlyContribution", () => {
  it("文档示例所需月投入约 26500", () => {
    const r = monthlyRateFromAnnual(0.06);
    const required = requiredMonthlyContribution(
      10_000_000,
      1_000_000,
      r,
      180,
    );
    expect(required).toBeGreaterThan(26_000);
    expect(required).toBeLessThan(27_000);
  });

  it("当前净资产已达标 → 所需为 0", () => {
    expect(requiredMonthlyContribution(1_000_000, 1_000_000, 0.005, 120)).toBe(
      0,
    );
  });

  it("无收益时线性反推", () => {
    const required = requiredMonthlyContribution(1_000_000, 0, 0, 100);
    expect(required).toBeCloseTo(10_000, 2);
  });
});

describe("monthsToReachGoal", () => {
  it("当前已达标 → 0", () => {
    expect(monthsToReachGoal(1_000_000, 1_000_000, 0, 0.005)).toBe(0);
  });

  it("超过模拟上限 → -1", () => {
    // 目标极大，月投入极小，永远达不到
    expect(monthsToReachGoal(10_000_000_000, 0, 1, 0)).toBe(-1);
  });

  it("返回正整数月数", () => {
    const r = monthlyRateFromAnnual(0.06);
    const m = monthsToReachGoal(10_000_000, 1_000_000, 50_000, r);
    expect(m).toBeGreaterThan(0);
    expect(m).toBeLessThan(180);
  });
});

describe("calculateWealth", () => {
  const result = calculateWealth(docExample);

  it("目标完成率 = 当前净资产 / 目标 = 10%", () => {
    expect(result.targetCompletionRate).toBeCloseTo(0.1, 3);
  });

  it("剩余缺口 = 900 万", () => {
    expect(result.remainingGap).toBeCloseTo(9_000_000, 2);
  });

  it("月缺口约 6500", () => {
    expect(result.monthlyGap).toBeGreaterThan(6_000);
    expect(result.monthlyGap).toBeLessThan(7_000);
  });

  it("到期预计资产约 813 万", () => {
    expect(result.projectedAmountAtTargetDate).toBeGreaterThan(8_100_000);
    expect(result.projectedAmountAtTargetDate).toBeLessThan(8_200_000);
  });

  it("按当前路径无法在 15 年内达成", () => {
    expect(result.canReachAtTargetDate).toBe(false);
    expect(result.targetGapAtTargetDate).toBeGreaterThan(1_800_000);
  });

  it("总月数 = 年限 × 12", () => {
    expect(result.totalMonths).toBe(180);
  });
});

describe("deriveSnapshotMetrics", () => {
  it("计算净资产、储蓄率、负债率、应急金覆盖", () => {
    const m = deriveSnapshotMetrics({
      totalAssets: 1_200_000,
      totalLiabilities: 200_000,
      monthlyIncome: 60_000,
      monthlyExpense: 35_000,
      emergencyFund: 140_000,
      monthlyContribution: 20_000,
    });
    expect(m.netWorth).toBe(1_000_000);
    expect(m.monthlySurplus).toBe(25_000);
    expect(m.savingsRate).toBeCloseTo(0.4167, 3);
    expect(m.debtRatio).toBeCloseTo(0.1667, 3);
    expect(m.emergencyFundMonths).toBeCloseTo(4, 3);
  });

  it("无收入时储蓄率为 0，不产生 NaN", () => {
    const m = deriveSnapshotMetrics({
      totalAssets: 100_000,
      totalLiabilities: 0,
      monthlyIncome: 0,
      monthlyExpense: 0,
      emergencyFund: 0,
      monthlyContribution: 0,
    });
    expect(m.savingsRate).toBe(0);
    expect(Number.isNaN(m.debtRatio)).toBe(false);
  });
});

describe("diffSnapshots", () => {
  it("计算两期变化", () => {
    const diff = diffSnapshots(
      {
        totalAssets: 1_030_000,
        totalLiabilities: 0,
        monthlyIncome: 60_000,
        monthlyExpense: 35_000,
        emergencyFund: 0,
        monthlyContribution: 20_000,
      },
      {
        totalAssets: 1_000_000,
        totalLiabilities: 0,
        monthlyIncome: 60_000,
        monthlyExpense: 37_000,
        emergencyFund: 0,
        monthlyContribution: 20_000,
      },
    );
    expect(diff.netWorthChange).toBe(30_000);
    expect(diff.expenseChange).toBe(-2_000);
    expect(diff.savingsRateChange).toBeGreaterThan(0);
  });
});

describe("sumLineItems", () => {
  it("按 type 汇总收入与支出", () => {
    const items: LineItem[] = [
      { type: "income", category: "salary", label: "工资", amount: 60000 },
      { type: "income", category: "stock", label: "炒股", amount: 5000 },
      { type: "expense", category: "rent", label: "房租", amount: 8000 },
      { type: "expense", category: "food", label: "餐饮", amount: 5000 },
    ];
    const result = sumLineItems(items);
    expect(result.income).toBe(65000);
    expect(result.expense).toBe(13000);
  });

  it("空数组返回 0/0", () => {
    expect(sumLineItems([])).toEqual({ income: 0, expense: 0 });
  });

  it("非数字 amount 安全降级为 0，不产生 NaN", () => {
    const items = [
      { type: "income", category: "x", label: "x", amount: NaN },
      { type: "expense", category: "y", label: "y", amount: 1000 },
    ] as LineItem[];
    const result = sumLineItems(items);
    expect(result.income).toBe(0);
    expect(result.expense).toBe(1000);
    expect(Number.isNaN(result.income)).toBe(false);
  });
});

describe("riskLevelFromReturn", () => {
  it("3% → 稳健", () => {
    expect(riskLevelFromReturn(0.03)).toBe("conservative");
  });

  it("6% → 平衡", () => {
    expect(riskLevelFromReturn(0.06)).toBe("balanced");
  });

  it("8% → 进取", () => {
    expect(riskLevelFromReturn(0.08)).toBe("aggressive");
  });

  it("边界：<5% 稳健，5-7% 平衡，>7% 进取", () => {
    expect(riskLevelFromReturn(0.049)).toBe("conservative");
    expect(riskLevelFromReturn(0.05)).toBe("balanced");
    expect(riskLevelFromReturn(0.07)).toBe("balanced");
    expect(riskLevelFromReturn(0.071)).toBe("aggressive");
  });

  it("自定义值 4% → 稳健、10% → 进取", () => {
    expect(riskLevelFromReturn(0.04)).toBe("conservative");
    expect(riskLevelFromReturn(0.1)).toBe("aggressive");
  });
});
