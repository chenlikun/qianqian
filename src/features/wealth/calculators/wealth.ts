import { MAX_SIMULATE_MONTHS } from "@/shared/constants/wealth";
import type { LineItem } from "@/shared/constants/wealth";
import type { CalculatorInput, CalculatorResult } from "../schemas/calculator";

/**
 * 月收益率 = (1 + 年化)^(1/12) - 1
 */
export function monthlyRateFromAnnual(annualReturn: number): number {
  if (annualReturn <= -1) return 0;
  return Math.pow(1 + annualReturn, 1 / 12) - 1;
}

/**
 * 未来资产估算（按月复利）：
 * 当前净资产 × (1+r)^n + 每月投入 × [((1+r)^n - 1) / r]
 * r = 0 时退化为无收益线性累加。
 */
export function projectFutureValue(
  currentNetWorth: number,
  monthlyContribution: number,
  monthlyRate: number,
  months: number,
): number {
  const growthFactor = Math.pow(1 + monthlyRate, months);
  if (monthlyRate === 0) {
    return currentNetWorth * growthFactor + monthlyContribution * months;
  }
  const annuityFactor = (growthFactor - 1) / monthlyRate;
  return currentNetWorth * growthFactor + monthlyContribution * annuityFactor;
}

/**
 * 反推每月所需投入，使 n 个月后达到目标。
 * r = 0 时：(目标 - 当前×(1+r)^n) / n
 */
export function requiredMonthlyContribution(
  targetAmount: number,
  currentNetWorth: number,
  monthlyRate: number,
  months: number,
): number {
  const growthFactor = Math.pow(1 + monthlyRate, months);
  const futureOfCurrent = currentNetWorth * growthFactor;
  const shortfall = targetAmount - futureOfCurrent;

  if (shortfall <= 0) return 0;

  if (monthlyRate === 0) {
    return shortfall / months;
  }
  const annuityFactor = (growthFactor - 1) / monthlyRate;
  return shortfall / annuityFactor;
}

/**
 * 当前路径预计达成时间（月数）。
 * 逐月模拟资产增长，直到 >= 目标。超过上限返回 -1。
 */
export function monthsToReachGoal(
  targetAmount: number,
  currentNetWorth: number,
  monthlyContribution: number,
  monthlyRate: number,
): number {
  if (currentNetWorth >= targetAmount) return 0;
  let balance = currentNetWorth;
  for (let m = 1; m <= MAX_SIMULATE_MONTHS; m++) {
    balance = balance * (1 + monthlyRate) + monthlyContribution;
    if (balance >= targetAmount) return m;
  }
  return -1;
}

/**
 * 主测算函数：根据输入计算全套指标。
 */
export function calculateWealth(input: CalculatorInput): CalculatorResult {
  const {
    targetAmount,
    targetYears,
    currentNetWorth,
    monthlyContribution,
    expectedAnnualReturn,
  } = input;

  const totalMonths = targetYears * 12;
  const monthlyRate = monthlyRateFromAnnual(expectedAnnualReturn);

  const projectedAmountAtTargetDate = projectFutureValue(
    currentNetWorth,
    monthlyContribution,
    monthlyRate,
    totalMonths,
  );

  const targetGapAtTargetDate = Math.max(
    0,
    targetAmount - projectedAmountAtTargetDate,
  );

  const required = requiredMonthlyContribution(
    targetAmount,
    currentNetWorth,
    monthlyRate,
    totalMonths,
  );

  const monthlyGap = Math.max(0, required - monthlyContribution);

  const projectedMonthsToGoal = monthsToReachGoal(
    targetAmount,
    currentNetWorth,
    monthlyContribution,
    monthlyRate,
  );

  const targetCompletionRate =
    targetAmount > 0 ? currentNetWorth / targetAmount : 0;

  return {
    targetCompletionRate: Math.min(1, targetCompletionRate),
    remainingGap: Math.max(0, targetAmount - currentNetWorth),
    projectedAmountAtTargetDate,
    targetGapAtTargetDate,
    requiredMonthlyContribution: required,
    monthlyGap,
    totalMonths,
    projectedMonthsToGoal,
    monthlyReturnRate: monthlyRate,
    canReachAtTargetDate: projectedAmountAtTargetDate >= targetAmount,
  };
}

// =====================================================================
// 快照派生指标
// =====================================================================

export interface SnapshotMetrics {
  netWorth: number;
  /** 月结余 = 收入 - 支出 */
  monthlySurplus: number;
  /** 储蓄率 = 结余 / 收入 */
  savingsRate: number;
  /** 负债率 = 负债 / 资产 */
  debtRatio: number;
  /** 应急金覆盖月数 = 应急金 / 月支出 */
  emergencyFundMonths: number;
}

export interface SnapshotInput {
  totalAssets: number;
  totalLiabilities: number;
  monthlyIncome: number;
  monthlyExpense: number;
  emergencyFund: number;
  monthlyContribution: number;
}

export function deriveSnapshotMetrics(input: SnapshotInput): SnapshotMetrics {
  const netWorth = input.totalAssets - input.totalLiabilities;
  const monthlySurplus = input.monthlyIncome - input.monthlyExpense;
  const savingsRate =
    input.monthlyIncome > 0 ? monthlySurplus / input.monthlyIncome : 0;
  const debtRatio =
    input.totalAssets > 0
      ? input.totalLiabilities / input.totalAssets
      : input.totalLiabilities > 0
        ? 1
        : 0;
  const emergencyFundMonths =
    input.monthlyExpense > 0 ? input.emergencyFund / input.monthlyExpense : 0;

  return {
    netWorth,
    monthlySurplus,
    savingsRate,
    debtRatio,
    emergencyFundMonths,
  };
}

/** 两个快照间的变化 */
export interface SnapshotDiff {
  netWorthChange: number;
  incomeChange: number;
  expenseChange: number;
  savingsRateChange: number;
  contributionChange: number;
}

export function diffSnapshots(
  current: SnapshotInput,
  previous: SnapshotInput,
): SnapshotDiff {
  const cur = deriveSnapshotMetrics(current);
  const prev = deriveSnapshotMetrics(previous);
  return {
    netWorthChange: cur.netWorth - prev.netWorth,
    incomeChange: current.monthlyIncome - previous.monthlyIncome,
    expenseChange: current.monthlyExpense - previous.monthlyExpense,
    savingsRateChange: cur.savingsRate - prev.savingsRate,
    contributionChange:
      current.monthlyContribution - previous.monthlyContribution,
  };
}

// =====================================================================
// 收支明细汇总
// =====================================================================

/**
 * 按明细项类型汇总：收入合计 / 支出合计。
 * 快照页录入明细项后，由本函数派生 monthlyIncome / monthlyExpense 落库。
 */
export function sumLineItems(items: LineItem[]): {
  income: number;
  expense: number;
} {
  let income = 0;
  let expense = 0;
  for (const item of items) {
    const amount = Number.isFinite(item.amount) ? item.amount : 0;
    if (item.type === "income") {
      income += amount;
    } else if (item.type === "expense") {
      expense += amount;
    }
  }
  return { income, expense };
}

