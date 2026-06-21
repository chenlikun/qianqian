import { z } from "zod";
import { RETURN_PRESETS, type RiskLevel } from "@/shared/constants/wealth";

/** 测算输入：目标 + 现状 */
export const calculatorInputSchema = z.object({
  targetAmount: z.number().positive("目标金额必须大于 0"),
  targetYears: z.number().int().min(1).max(50, "目标年限需在 1-50 年之间"),
  currentNetWorth: z.number().min(0, "当前净资产不能为负"),
  monthlyContribution: z.number().min(0, "每月投入不能为负"),
  expectedAnnualReturn: z.number().min(0).max(0.25, "年化收益率需在 0-25% 之间"),
  riskLevel: z.enum(["conservative", "balanced", "aggressive"]).default("balanced"),
});

export type CalculatorInput = z.infer<typeof calculatorInputSchema>;

/** 测算结果 */
export interface CalculatorResult {
  /** 目标完成率 0-1 */
  targetCompletionRate: number;
  /** 剩余缺口 */
  remainingGap: number;
  /** 按当前路径，到期日预计资产 */
  projectedAmountAtTargetDate: number;
  /** 到期日时的目标缺口（目标 - 到期预计资产） */
  targetGapAtTargetDate: number;
  /** 按期达成所需每月投入 */
  requiredMonthlyContribution: number;
  /** 当前每月投入缺口（所需 - 当前） */
  monthlyGap: number;
  /** 月数 */
  totalMonths: number;
  /** 当前路径预计达成所需月数（-1 表示超出模拟上限） */
  projectedMonthsToGoal: number;
  /** 月收益率 */
  monthlyReturnRate: number;
  /** 是否可达成 */
  canReachAtTargetDate: boolean;
}

export const riskLevelSchema = z.enum([
  "conservative",
  "balanced",
  "aggressive",
]) as z.ZodType<RiskLevel>;

/** 收益率预设值，供表单使用 */
export const RETURN_OPTIONS = RETURN_PRESETS.map((p) => p.value);
