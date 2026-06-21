import type { CalculatorResult } from "@/features/wealth/schemas/calculator";
import type { SnapshotMetrics } from "@/features/wealth/calculators/wealth";
import type {
  WealthGoal,
  WealthFinancialSnapshot,
} from "@/core/supabase/database.types";

/**
 * 财富状态诊断类型。
 * 规则层负责判断，AI / fallback 只负责表达，保证诊断稳定可解释。
 */
export type DiagnosisType =
  | "data_insufficient" // 数据不足，先补快照
  | "cashflow_tight" // 现金流不足（结余/储蓄率低）
  | "emergency_fund_low" // 应急金不足
  | "debt_high" // 负债率偏高
  | "goal_unreachable" // 当前路径目标不可达
  | "on_track"; // 当前路径健康

export type Severity = "info" | "warning" | "danger";

export type StatusLabel =
  | "normal" // 正常推进
  | "slight_off" // 轻微偏离
  | "off_track" // 明显偏离
  | "data_needed" // 数据不足
  | "near_goal"; // 已接近目标

export interface PriorityAction {
  /** 动作类型，对应 task_type */
  taskType:
    | "saving"
    | "expense_control"
    | "income_growth"
    | "investment_discipline"
    | "learning"
    | "review";
  /** 动作标题（用户可读） */
  title: string;
  /** 为什么是它 */
  reason: string;
  /** 建议目标值（可验收任务的 target_value） */
  targetValue?: number;
  /** 当前值（可验收任务的 current_value） */
  currentValue?: number;
  /** 当前值标签 */
  currentValueLabel?: string;
  /** 目标值标签 */
  targetValueLabel?: string;
  /** 完成后对目标的影响说明 */
  impact: string;
}

export interface DiagnosisResult {
  type: DiagnosisType;
  severity: Severity;
  statusLabel: StatusLabel;
  statusText: string;
  /** 一句话瓶颈诊断 */
  bottleneck: string;
  /** 本月唯一优先动作 */
  priorityAction: PriorityAction;
}

export interface DiagnosisInput {
  goal: Pick<
    WealthGoal,
    | "target_amount"
    | "monthly_contribution"
    | "expected_annual_return"
    | "target_date"
  >;
  snapshot: WealthFinancialSnapshot | null;
  metrics: SnapshotMetrics | null;
  result: CalculatorResult;
}

/** 诊断阈值常量 */
const THRESHOLDS = {
  savingsRateHealthy: 0.2, // 储蓄率 < 20% 视为现金流偏紧
  emergencyFundMonthsHealthy: 3, // 应急金 < 3 个月支出视为不足
  debtRatioHigh: 0.5, // 负债率 > 50% 视为偏高
  nearGoalCompletion: 0.8, // 完成率 >= 80% 视为接近目标
};

const STATUS_TEXT: Record<StatusLabel, string> = {
  normal: "正常推进",
  slight_off: "轻微偏离",
  off_track: "明显偏离",
  data_needed: "数据不足",
  near_goal: "已接近目标",
};

const CATEGORY_LABEL = {
  saving: "储蓄投入",
  expense_control: "支出控制",
  income_growth: "收入增长",
  investment_discipline: "投资纪律",
  learning: "学习成长",
  review: "复盘",
} as const;

/**
 * 财富状态诊断主函数。
 * 优先级：数据不足 → 应急金不足 → 负债偏高 → 现金流不足 → 目标不可达 → 健康。
 * 取最严重的瓶颈作为本月优先解决项。
 */
export function diagnoseWealthState(input: DiagnosisInput): DiagnosisResult {
  const { goal, snapshot, metrics, result } = input;

  // 数据不足：无快照或无收支数据
  if (!snapshot || !metrics || snapshot.monthly_income <= 0) {
    return dataInsufficient();
  }

  const completion = result.targetCompletionRate;

  // 接近目标
  if (completion >= THRESHOLDS.nearGoalCompletion) {
    return nearGoal(result, goal);
  }

  // 应急金不足
  if (
    metrics.emergencyFundMonths < THRESHOLDS.emergencyFundMonthsHealthy &&
    snapshot.monthly_expense > 0
  ) {
    return emergencyFundLow(metrics, snapshot, goal);
  }

  // 负债偏高
  if (metrics.debtRatio > THRESHOLDS.debtRatioHigh) {
    return debtHigh(metrics, goal);
  }

  // 现金流不足
  if (metrics.savingsRate < THRESHOLDS.savingsRateHealthy) {
    return cashflowTight(metrics, goal, result);
  }

  // 目标不可达（现金流/负债/应急金都还行，但按当前路径到不了）
  if (!result.canReachAtTargetDate && result.projectedMonthsToGoal < 0) {
    return goalUnreachable(result, goal);
  }

  // 健康
  return onTrack(result, goal, metrics);
}

function dataInsufficient(): DiagnosisResult {
  return {
    type: "data_insufficient",
    severity: "info",
    statusLabel: "data_needed",
    statusText: STATUS_TEXT.data_needed,
    bottleneck: "还没有填写财务快照，无法判断当前瓶颈。",
    priorityAction: {
      taskType: "review",
      title: "填写首次财务快照",
      reason: "有了月度收支与资产负债数据，才能诊断你的真实财务状态。",
      impact: "填写后系统会给出本月最该做的事，并重算目标进度。",
    },
  };
}

function nearGoal(
  result: CalculatorResult,
  goal: DiagnosisInput["goal"],
): DiagnosisResult {
  const remaining = Math.round(result.remainingGap);
  return {
    type: "on_track",
    severity: "info",
    statusLabel: "near_goal",
    statusText: STATUS_TEXT.near_goal,
    bottleneck: `目标已完成 ${(result.targetCompletionRate * 100).toFixed(1)}%，接近达成，关键是保持纪律不中断。`,
    priorityAction: {
      taskType: "saving",
      title: `保持每月投入 ${Math.round(goal.monthly_contribution)} 元`,
      reason: "接近目标时最怕因松懈中断投入，纪律性比收益率更重要。",
      currentValue: Math.round(goal.monthly_contribution),
      targetValue: Math.round(goal.monthly_contribution),
      currentValueLabel: "当前月投入",
      targetValueLabel: "本月目标投入",
      impact: `保持投入，剩余缺口 ${remaining} 元将稳步缩小。`,
    },
  };
}

function emergencyFundLow(
  metrics: SnapshotMetrics,
  snapshot: WealthFinancialSnapshot,
  goal: DiagnosisInput["goal"],
): DiagnosisResult {
  const months = metrics.emergencyFundMonths;
  const targetMonths = THRESHOLDS.emergencyFundMonthsHealthy;
  const emergencyFund = snapshot.emergency_fund ?? 0;
  const gap = Math.max(
    0,
    Math.round(snapshot.monthly_expense * targetMonths - emergencyFund),
  );
  return {
    type: "emergency_fund_low",
    severity: "warning",
    statusLabel: "slight_off",
    statusText: STATUS_TEXT.slight_off,
    bottleneck: `应急金仅能覆盖 ${months.toFixed(1)} 个月支出，低于 ${targetMonths} 个月的安全线，抗风险能力不足。`,
    priorityAction: {
      taskType: "saving",
      title: `本月先把应急金补到 ${targetMonths} 个月支出`,
      reason: "应急金是财务安全的底座，比追赶投资收益更优先。",
      currentValue: Math.round(emergencyFund),
      targetValue: Math.round(snapshot.monthly_expense * targetMonths),
      currentValueLabel: `当前应急金（覆盖 ${months.toFixed(1)} 月）`,
      targetValueLabel: `目标应急金（覆盖 ${targetMonths} 月）`,
      impact: `补足后抗风险能力提升，再继续向目标推进。本月需补 ${gap} 元。`,
    },
  };
}

function debtHigh(
  metrics: SnapshotMetrics,
  goal: DiagnosisInput["goal"],
): DiagnosisResult {
  const ratio = metrics.debtRatio;
  return {
    type: "debt_high",
    severity: "warning",
    statusLabel: "off_track",
    statusText: STATUS_TEXT.off_track,
    bottleneck: `负债率 ${(ratio * 100).toFixed(0)}% 偏高，每月支出中还款压力大，侵蚀可用于目标的现金流。`,
    priorityAction: {
      taskType: "expense_control",
      title: "本月优先还掉一笔高息负债",
      reason: "降低高息负债能直接释放现金流，比同等金额的投资收益更划算。",
      currentValue: Math.round(metrics.debtRatio * 100),
      targetValue: 50,
      currentValueLabel: `当前负债率 ${(ratio * 100).toFixed(0)}%`,
      targetValueLabel: "目标负债率 ≤ 50%",
      impact: "负债率下降后，月结余更多可用于目标投入。",
    },
  };
}

function cashflowTight(
  metrics: SnapshotMetrics,
  goal: DiagnosisInput["goal"],
  result: CalculatorResult,
): DiagnosisResult {
  const savingsRate = metrics.savingsRate;
  const required = Math.round(result.requiredMonthlyContribution);
  const current = Math.round(goal.monthly_contribution);
  const canReach = result.canReachAtTargetDate;
  return {
    type: "cashflow_tight",
    severity: canReach ? "warning" : "danger",
    statusLabel: canReach ? "slight_off" : "off_track",
    statusText: canReach ? STATUS_TEXT.slight_off : STATUS_TEXT.off_track,
    bottleneck: `储蓄率仅 ${(savingsRate * 100).toFixed(0)}%，现金流偏紧是当前最大瓶颈，而非投资收益率。`,
    priorityAction: {
      taskType: "income_growth",
      title: required > current
        ? `本月把月投入从 ${current} 元提升到 ${required} 元`
        : "本月寻找一个增加收入的机会",
      reason: "现金流不足时，提升可投入金额对目标的拉动远大于调整收益率。",
      currentValue: current,
      targetValue: Math.max(current, required),
      currentValueLabel: "当前月投入",
      targetValueLabel: "本月目标投入",
      impact: required > current
        ? `投入提升后，每月缺口 ${Math.round(result.monthlyGap)} 元将缩小。`
        : "收入增长能直接扩大可投入空间。",
    },
  };
}

function goalUnreachable(
  result: CalculatorResult,
  goal: DiagnosisInput["goal"],
): DiagnosisResult {
  return {
    type: "goal_unreachable",
    severity: "danger",
    statusLabel: "off_track",
    statusText: STATUS_TEXT.off_track,
    bottleneck: `按当前路径 50 年内难以达成目标，需要调整投入、期限或收益率中的至少一项。`,
    priorityAction: {
      taskType: "review",
      title: "重新评估目标期限或月投入",
      reason: "目标不可达时，调整变量比硬扛更现实，避免因焦虑放弃。",
      currentValue: Math.round(result.requiredMonthlyContribution),
      targetValue: Math.round(result.requiredMonthlyContribution),
      currentValueLabel: "当前月投入",
      targetValueLabel: "按期达成所需月投入",
      impact: `把月投入提到 ${Math.round(result.requiredMonthlyContribution)} 元，或延长目标年限，可让目标重新可达。`,
    },
  };
}

function onTrack(
  result: CalculatorResult,
  goal: DiagnosisInput["goal"],
  metrics: SnapshotMetrics,
): DiagnosisResult {
  return {
    type: "on_track",
    severity: "info",
    statusLabel: "normal",
    statusText: STATUS_TEXT.normal,
    bottleneck: `当前路径健康：储蓄率 ${(metrics.savingsRate * 100).toFixed(0)}%、负债率 ${(metrics.debtRatio * 100).toFixed(0)}%，按当前节奏预计可达成目标。`,
    priorityAction: {
      taskType: "saving",
      title: `保持每月投入 ${Math.round(goal.monthly_contribution)} 元`,
      reason: "路径健康时，最大的风险是中断，而非不够激进。",
      currentValue: Math.round(goal.monthly_contribution),
      targetValue: Math.round(goal.monthly_contribution),
      currentValueLabel: "当前月投入",
      targetValueLabel: "本月目标投入",
      impact: "保持纪律，目标预计如期达成。",
    },
  };
}

export { CATEGORY_LABEL, THRESHOLDS };
