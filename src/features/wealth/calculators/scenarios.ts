import type { CalculatorInput, CalculatorResult } from "../schemas/calculator";
import { calculateWealth } from "./wealth";

/**
 * 情景对比：基于用户测算输入，生成几条可选调整路径。
 * 把「我做不到」变成「我可以选择」，降低大目标带来的焦虑。
 * 纯函数，完全复用 calculateWealth，不重写复利逻辑。
 */
export type ScenarioAdjustKind =
  | "contribution_up" // 每月多投入
  | "extend_years" // 延长目标期限
  | "lower_return" // 降低预期收益率（保守口径）
  | "lower_target"; // 降低目标金额

export interface ScenarioPath {
  kind: ScenarioAdjustKind;
  /** 调整说明，如「每月多投入 3,000 元」 */
  title: string;
  /** 克制的补充说明，赋能语气 */
  note: string;
  /** 调整后的输入 */
  adjustedInput: CalculatorInput;
  /** 调整后测算结果 */
  adjustedResult: CalculatorResult;
  /** 调整后能否按期达成 */
  canReachOnTime: boolean;
  /** 调整后按当前路径预计达成时间（月，-1 表示超模拟上限） */
  projectedMonths: number;
  /** 按期达成所需每月投入（仅 contribution_up 有意义） */
  requiredMonthly?: number;
}

/** 情景生成常量 */
const SCENARIO = {
  contributionStepRatio: 0.5, // 每月多投入 = 月缺口 × 50%
  contributionMinStep: 500, // 月缺口过小时的下限
  extendYearsOptions: [5, 3], // 取首个不超上限的
  maxTargetYears: 50, // 与 calculatorInputSchema 上限对齐
  conservativeReturn: 0.03, // 保守路径收益率（与 RETURN_PRESETS[0] 对齐）
  targetReductionRatio: 0.2, // 目标 -20%
} as const;

/** 向上取整到百位，避免「多投 3,247 元」这种零碎数字 */
function roundUpToHundred(v: number): number {
  return Math.ceil(v / 100) * 100;
}

/**
 * 生成情景对比路径，顺序固定：contribution_up → extend_years → lower_return → lower_target。
 * 已按期达标用户只保留 lower_return；完全不可达用户跳过 lower_return。
 */
export function generateScenarioPaths(input: CalculatorInput): ScenarioPath[] {
  const baseline = calculateWealth(input);
  const paths: ScenarioPath[] = [];
  const unreachable = baseline.projectedMonthsToGoal < 0;

  // 1. 每月多投入：未按期达标、有月缺口、且当前有月投入时生成
  if (
    !baseline.canReachAtTargetDate &&
    baseline.monthlyGap > 0 &&
    input.monthlyContribution > 0
  ) {
    const step = roundUpToHundred(
      Math.max(baseline.monthlyGap * SCENARIO.contributionStepRatio, SCENARIO.contributionMinStep),
    );
    const adjustedInput: CalculatorInput = {
      ...input,
      monthlyContribution: input.monthlyContribution + step,
    };
    const adjustedResult = calculateWealth(adjustedInput);
    const coversGap = step >= baseline.monthlyGap;
    paths.push({
      kind: "contribution_up",
      title: `每月多投入 ${step.toLocaleString()} 元`,
      note: coversGap
        ? "这一步基本补齐缺口，压力较大但路径清晰，可拆成收入提升与支出压缩两步完成。"
        : "这一步先缩小一部分缺口，结合收入提升与支出压缩分步完成，不必一次到位。",
      adjustedInput,
      adjustedResult,
      canReachOnTime: adjustedResult.canReachAtTargetDate,
      projectedMonths: adjustedResult.projectedMonthsToGoal,
      requiredMonthly: adjustedResult.requiredMonthlyContribution,
    });
  }

  // 2. 延长目标期限：未按期达标时，在 50 年上限内尽量延长
  if (!baseline.canReachAtTargetDate) {
    const extendYears = SCENARIO.extendYearsOptions.find(
      (n) => input.targetYears + n <= SCENARIO.maxTargetYears,
    );
    if (extendYears) {
      const adjustedInput: CalculatorInput = {
        ...input,
        targetYears: input.targetYears + extendYears,
      };
      const adjustedResult = calculateWealth(adjustedInput);
      paths.push({
        kind: "extend_years",
        title: `目标期限延长 ${extendYears} 年`,
        note: adjustedResult.canReachAtTargetDate
          ? `延长时间是最直接的降压方式，关键是这 ${extendYears} 年里保持投入不中断。`
          : "延长后仍偏紧，建议同时小幅提升月投入，让目标重新可达。",
        adjustedInput,
        adjustedResult,
        canReachOnTime: adjustedResult.canReachAtTargetDate,
        projectedMonths: adjustedResult.projectedMonthsToGoal,
      });
    }
  }

  // 3. 降低预期收益率（保守口径）：当前收益率高于 3% 时生成。
  //    完全不可达时跳过（保守口径本就不可达，无对比价值）。
  if (input.expectedAnnualReturn > SCENARIO.conservativeReturn && !unreachable) {
    const adjustedInput: CalculatorInput = {
      ...input,
      expectedAnnualReturn: SCENARIO.conservativeReturn,
    };
    const adjustedResult = calculateWealth(adjustedInput);
    paths.push({
      kind: "lower_return",
      title: "按保守收益率 3% 重算",
      note: "若实际收益不及预期，这是更稳健的下限场景；可据此预留安全边际，不必为追赶收益盲目提高风险。",
      adjustedInput,
      adjustedResult,
      canReachOnTime: adjustedResult.canReachAtTargetDate,
      projectedMonths: adjustedResult.projectedMonthsToGoal,
    });
  }

  // 4. 降低目标金额：未按期达标时，目标 × 0.8
  if (!baseline.canReachAtTargetDate && input.targetAmount > 0) {
    const adjustedInput: CalculatorInput = {
      ...input,
      targetAmount: Math.round(input.targetAmount * (1 - SCENARIO.targetReductionRatio)),
    };
    const adjustedResult = calculateWealth(adjustedInput);
    paths.push({
      kind: "lower_target",
      title: "目标金额下调 20%",
      note: "把目标拆成里程碑，先达成八成，再视情况冲刺，避免一次性压力过大而放弃。",
      adjustedInput,
      adjustedResult,
      canReachOnTime: adjustedResult.canReachAtTargetDate,
      projectedMonths: adjustedResult.projectedMonthsToGoal,
    });
  }

  return paths;
}
