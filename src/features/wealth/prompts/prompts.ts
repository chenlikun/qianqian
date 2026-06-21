import type { CalculatorResult } from "@/features/wealth/schemas/calculator";
import type {
  WealthGoal,
  WealthFinancialSnapshot,
  WealthSuccessJournal,
} from "@/core/supabase/database.types";
import type { DiagnosisResult } from "@/features/wealth/calculators/diagnosis";
import { RISK_LEVEL_LABEL } from "@/shared/constants/wealth";

interface PromptResult {
  messages: { role: "system" | "user"; content: string }[];
}

const SYSTEM_PROMPT = `你是「钱钱」AI 财富目标教练。你的职责是：总结、诊断、行动建议、鼓励、风险提醒。

你必须严格遵守：
1. 不推荐任何具体股票、基金、保险、理财产品。
2. 不承诺收益，不使用「稳赚」「保本」「必涨」「推荐买入」等表述。
3. 不提供个性化证券投资建议，不指导加杠杆，不鼓励高风险投机。
4. 使用「测算」「假设」「规划」等克制措辞，不制造焦虑。
5. 语气清晰、克制、有鼓励感，不夸大。

你的输出必须是单个 JSON 对象，字段：title, summary, diagnosis, suggestions(字符串数组), action_items(对象数组，每项含 type 与 title，type 取自 saving/expense_control/income_growth/investment_discipline/learning/review), risk_notes。
所有文本用简体中文，金额用整数元，不要包含货币符号。`;

interface InitialAnalysisInput {
  goalName: string;
  targetAmount: number;
  targetYears: number;
  currentNetWorth: number;
  monthlyContribution: number;
  expectedAnnualReturn: number;
  riskLevel: keyof typeof RISK_LEVEL_LABEL;
  result: CalculatorResult;
}

export function buildInitialAnalysisPrompt(
  input: InitialAnalysisInput,
): PromptResult {
  const {
    goalName,
    targetAmount,
    targetYears,
    currentNetWorth,
    monthlyContribution,
    expectedAnnualReturn,
    riskLevel,
    result,
  } = input;

  const userPrompt = `请基于以下脱敏的财富目标测算数据，生成首次目标分析报告。

目标名称：${goalName}
目标金额：${targetAmount} 元
目标年限：${targetYears} 年
当前净资产：${currentNetWorth} 元
当前每月投入：${monthlyContribution} 元
预期年化收益率：${(expectedAnnualReturn * 100).toFixed(1)}%
风险偏好：${RISK_LEVEL_LABEL[riskLevel]}

测算结果：
- 目标完成率：${(result.targetCompletionRate * 100).toFixed(1)}%
- 剩余缺口：${result.remainingGap.toFixed(0)} 元
- 按当前路径 ${targetYears} 年后预计资产：${result.projectedAmountAtTargetDate.toFixed(0)} 元
- 到期目标缺口：${result.targetGapAtTargetDate.toFixed(0)} 元
- 按期达成所需每月投入：${result.requiredMonthlyContribution.toFixed(0)} 元
- 当前每月投入缺口：${result.monthlyGap.toFixed(0)} 元
- 当前路径预计达成所需月数：${result.projectedMonthsToGoal > 0 ? result.projectedMonthsToGoal + " 个月" : "超过 50 年，按当前路径难以达成"}

请输出 JSON，包含 3-4 条 suggestions 和 3 个 action_items。risk_notes 必须包含「测算基于假设收益率，不构成投资建议」的含义。`;

  return {
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
  };
}

interface MonthlyReviewInput {
  goal: Pick<
    WealthGoal,
    "name" | "target_amount" | "target_date" | "expected_annual_return"
  >;
  current: WealthFinancialSnapshot;
  previous: WealthFinancialSnapshot | null;
  metrics: {
    netWorthChange: number;
    savingsRate: number;
    targetProgress: number;
    monthlyRequiredContribution: number;
    monthlyGap: number;
  };
  diagnosis: DiagnosisResult;
  journals: WealthSuccessJournal[];
}

export function buildMonthlyReviewPrompt(input: MonthlyReviewInput): PromptResult {
  const { goal, current, previous, metrics, diagnosis, journals } = input;

  const prevBlock = previous
    ? `上月快照：净资产 ${previous.net_worth} 元，月收入 ${previous.monthly_income} 元，月支出 ${previous.monthly_expense} 元，月结余 ${previous.monthly_surplus} 元，月投入 ${previous.monthly_contribution} 元`
    : "上月快照：无（本月为首次记录）";

  const changeDirection =
    metrics.netWorthChange > 0
      ? `净资产增加 ${Math.abs(metrics.netWorthChange).toFixed(0)} 元（变好）`
      : metrics.netWorthChange < 0
        ? `净资产减少 ${Math.abs(metrics.netWorthChange).toFixed(0)} 元（变差）`
        : "净资产持平";

  const journalBlock =
    journals.length > 0
      ? `本月成功日记 ${journals.length} 条：\n${journals
          .map((j) => `- [${j.category}] ${j.content}`)
          .join("\n")}`
      : "本月成功日记：无";

  const userPrompt = `请基于以下脱敏数据生成本月财富复盘报告。

目标：${goal.name}，目标金额 ${goal.target_amount} 元，目标日期 ${goal.target_date}，预期年化 ${(goal.expected_annual_return * 100).toFixed(1)}%

本月快照（${current.snapshot_month}）：
- 净资产 ${current.net_worth} 元
- 月收入 ${current.monthly_income} 元，月支出 ${current.monthly_expense} 元，月结余 ${current.monthly_surplus} 元
- 月投入 ${current.monthly_contribution} 元
- 总资产 ${current.total_assets} 元，总负债 ${current.total_liabilities} 元

${prevBlock}

测算变化：
- 净资产变化：${changeDirection}
- 储蓄率：${(metrics.savingsRate * 100).toFixed(1)}%
- 目标进度：${(metrics.targetProgress * 100).toFixed(1)}%
- 目标所需每月投入：${metrics.monthlyRequiredContribution.toFixed(0)} 元
- 每月投入缺口：${metrics.monthlyGap.toFixed(0)} 元

系统规则诊断（请基于此诊断展开表达，不要推翻）：
- 瓶颈类型：${diagnosis.type}
- 瓶颈说明：${diagnosis.bottleneck}
- 本月最关键动作：${diagnosis.priorityAction.title}
- 动作原因：${diagnosis.priorityAction.reason}
- 完成影响：${diagnosis.priorityAction.impact}

${journalBlock}

请输出 JSON，要求：
1. summary 先点明本月变好还是变差，再用一两句总结；
2. diagnosis 围绕系统诊断的瓶颈展开，不要泛泛而谈；
3. suggestions 给 3 条，其中第 1 条必须是「本月最关键动作」相关；
4. action_items 给 3 个，第 1 个对应本月最关键动作；
5. 如有成功日记，在 summary 或 suggestions 中肯定用户做对的行为；
6. risk_notes 提醒不要为弥补缺口盲目提高风险。`;

  return {
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
  };
}
