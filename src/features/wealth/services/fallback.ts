import type { AiReportPayload } from "@/core/ai/schemas";
import type { CalculatorResult } from "@/features/wealth/schemas/calculator";
import type {
  WealthGoal,
  WealthFinancialSnapshot,
  WealthSuccessJournal,
} from "@/core/supabase/database.types";
import type { DiagnosisResult } from "@/features/wealth/calculators/diagnosis";
import {
  formatCurrencyCompact,
  formatDuration,
  formatPercent,
} from "@/shared/utils/format";

const RISK_NOTE =
  "以上测算基于假设收益率，不代表实际收益，也不构成投资建议。不要为追赶目标盲目提高投资风险。";

/**
 * 本地规则 fallback：AI 未配置或失败时，基于测算数据生成结构化报告。
 * 保证页面可用，文案克制合规。
 */
export function fallbackInitialAnalysis(
  goalName: string,
  result: CalculatorResult,
  monthlyContribution: number,
): AiReportPayload {
  const completion = formatPercent(result.targetCompletionRate);
  const gap = formatCurrencyCompact(result.remainingGap);
  const projected = formatCurrencyCompact(result.projectedAmountAtTargetDate);
  const required = Math.round(result.requiredMonthlyContribution);
  const months = result.projectedMonthsToGoal;

  const summary = result.canReachAtTargetDate
    ? `你的「${goalName}」当前完成率 ${completion}，按当前每月投入与预期收益率，目标年限内预计可达成，预计到期资产约 ${projected}。`
    : `你的「${goalName}」当前完成率 ${completion}，离目标还有约 ${gap}。按当前路径，目标年限内预计资产约 ${projected}，仍有缺口。`;

  const diagnosis = result.monthlyGap > 0
    ? `当前最大瓶颈是每月可投入现金流不足：按期达成需要每月约 ${required} 元，目前每月投入 ${monthlyContribution} 元，缺口 ${Math.round(result.monthlyGap)} 元。优先提升储蓄或收入，而不是提高投资风险。`
    : `当前每月投入已能满足目标所需，关键在于长期坚持纪律性投入，并控制非必要支出。`;

  const suggestions: string[] = [];
  if (result.monthlyGap > 0) {
    suggestions.push(
      `优先把每月投入从 ${monthlyContribution} 元提升到约 ${required} 元。`,
    );
    suggestions.push("未来 12 个月重点提升收入或降低非必要支出。");
  } else {
    suggestions.push("保持当前每月固定投入，养成纪律性储蓄习惯。");
  }
  suggestions.push("不要为了追赶目标盲目提高投资风险。");
  suggestions.push("每月固定更新一次净资产，持续追踪进度。");

  return {
    title: `「${goalName}」目标分析`,
    summary,
    diagnosis,
    suggestions,
    action_items: [
      {
        type: "saving",
        title: `本月固定投入 ${Math.max(monthlyContribution, required)} 元到目标账户`,
      },
      { type: "income_growth", title: "本月寻找 1 个增加收入的机会" },
      { type: "review", title: "月底更新一次净资产" },
    ],
    risk_notes: RISK_NOTE,
  };
}

export function fallbackMonthlyReview(
  goal: Pick<WealthGoal, "name" | "target_amount">,
  current: WealthFinancialSnapshot,
  previous: WealthFinancialSnapshot | null,
  metrics: {
    netWorthChange: number;
    savingsRate: number;
    monthlyRequiredContribution: number;
    monthlyGap: number;
  },
  diagnosis: DiagnosisResult,
  journals: WealthSuccessJournal[],
): AiReportPayload {
  const change = Math.round(metrics.netWorthChange);
  const changeDirection =
    change > 0
      ? `本月净资产增加 ${formatCurrencyCompact(change)}，方向变好`
      : change < 0
        ? `本月净资产减少 ${formatCurrencyCompact(Math.abs(change))}，需关注`
        : "本月净资产持平";
  const savingsRate = formatPercent(metrics.savingsRate);

  const journalNote =
    journals.length > 0
      ? `本月你记录了 ${journals.length} 条正向行为，说明你在持续行动。`
      : "";

  const summary = previous
    ? `${changeDirection}，储蓄率 ${savingsRate}。${journalNote}`
    : `本月是你首次记录财务快照，净资产 ${formatCurrencyCompact(current.net_worth)}，储蓄率 ${savingsRate}。${journalNote}`;

  // 围绕系统诊断展开
  const diagnosisText = `${diagnosis.bottleneck} 本月最该解决的是：${diagnosis.priorityAction.title}。${diagnosis.priorityAction.impact}`;

  const suggestions = [
    `${diagnosis.priorityAction.title}（${diagnosis.priorityAction.reason}）`,
    `保持每月 ${current.monthly_contribution} 元的固定投入。`,
    "下个月关注非必要支出与收入增长机会。",
  ];

  const monthLabel = current.snapshot_month.slice(0, 7);

  // action_items 第 1 个对应本月最关键动作
  const priorityItem = {
    type: diagnosis.priorityAction.taskType,
    title: diagnosis.priorityAction.title,
  };

  return {
    title: `${monthLabel} 财富复盘`,
    summary,
    diagnosis: diagnosisText,
    suggestions,
    action_items: [
      priorityItem,
      { type: "expense_control", title: "审视并减少一项非必要支出" },
      { type: "income_growth", title: "尝试新增一个收入增长机会" },
    ],
    risk_notes: RISK_NOTE,
  };
}
