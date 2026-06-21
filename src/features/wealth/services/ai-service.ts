import { callAi, isAiConfigured } from "@/core/ai/ai-gateway";
import { aiReportSchema, type AiReportPayload } from "@/core/ai/schemas";
import { createServiceClient } from "@/core/supabase/server";
import { logEvent } from "@/core/analytics/events";
import {
  buildInitialAnalysisPrompt,
  buildMonthlyReviewPrompt,
} from "@/features/wealth/prompts/prompts";
import {
  fallbackInitialAnalysis,
  fallbackMonthlyReview,
} from "@/features/wealth/services/fallback";
import {
  createReport,
  createTasksFromActionItems,
  createTasksWithDetails,
  deleteTasksByMonth,
  findLatestSnapshot,
  findSnapshots,
  findJournals,
} from "@/features/wealth/repositories/wealth-repository";
import { calculateWealth } from "@/features/wealth/calculators/wealth";
import { deriveSnapshotMetrics } from "@/features/wealth/calculators/wealth";
import { monthlyRateFromAnnual } from "@/features/wealth/calculators/wealth";
import { requiredMonthlyContribution } from "@/features/wealth/calculators/wealth";
import { diagnoseWealthState } from "@/features/wealth/calculators/diagnosis";
import type {
  PriorityAction,
  DiagnosisResult,
} from "@/features/wealth/calculators/diagnosis";
import type {
  ActionTaskInput,
} from "@/features/wealth/repositories/wealth-repository";
import type {
  WealthSuccessJournal,
  TaskType,
} from "@/core/supabase/database.types";
import { currentMonth } from "@/shared/utils/format";
import type {
  ReportType,
  WealthAiReport,
  WealthGoal,
} from "@/core/supabase/database.types";
import type { CalculatorResult } from "@/features/wealth/schemas/calculator";

const APP_KEY = process.env.APP_KEY || "qianqian-wealth";

interface InitialAnalysisArgs {
  goal: WealthGoal;
  result: CalculatorResult;
}

/**
 * 生成首次目标分析，落库，并生成行动任务。
 * AI 失败时自动走本地 fallback，保证可用。
 */
export async function generateInitialAnalysis({
  goal,
  result,
}: InitialAnalysisArgs): Promise<WealthAiReport> {
  const payload = await runWithFallback(async () => {
    const { messages } = buildInitialAnalysisPrompt({
      goalName: goal.name,
      targetAmount: goal.target_amount,
      targetYears: Math.max(
        1,
        Math.round(
          (new Date(goal.target_date).getTime() -
            new Date(goal.created_at).getTime()) /
            (1000 * 60 * 60 * 24 * 30.44) /
            12,
        ),
      ),
      currentNetWorth: goal.initial_net_worth,
      monthlyContribution: goal.monthly_contribution,
      expectedAnnualReturn: goal.expected_annual_return,
      riskLevel: goal.risk_level,
      result,
    });
    return callAi({ messages, schema: aiReportSchema });
  }, () =>
    fallbackInitialAnalysis(
      goal.name,
      result,
      goal.monthly_contribution,
    ),
  );

  const report = await createReport({
    user_id: goal.user_id,
    goal_id: goal.id,
    snapshot_id: null,
    report_type: "initial_analysis",
    title: payload.title,
    summary: payload.summary,
    diagnosis: payload.diagnosis,
    suggestions: payload.suggestions,
    action_items: payload.action_items,
    risk_notes: payload.risk_notes,
    model_name: isAiConfigured
      ? process.env.DEEPSEEK_MODEL || "deepseek-chat"
      : "local-fallback",
  });

  // 埋点：AI 报告生成成功
  await logEvent("wealth_ai_report_generated", {
    userId: goal.user_id,
    properties: { report_type: "initial_analysis", model: report.model_name },
  }).catch(() => {});

  // 生成当月行动任务
  await createTasksFromActionItems(
    goal.id,
    goal.user_id,
    currentMonth(),
    payload.action_items,
  ).catch(() => {
    // 任务生成失败不影响报告展示
  });

  return report;
}

interface MonthlyReviewArgs {
  goal: WealthGoal;
}

/**
 * 生成月度复盘，落库，并生成下月行动任务。
 */
export async function generateMonthlyReview({
  goal,
}: MonthlyReviewArgs): Promise<WealthAiReport> {
  const snapshots = await findSnapshots(goal.id);
  if (snapshots.length === 0) {
    throw new Error("尚无财务快照，无法生成月度复盘");
  }

  const current = snapshots[snapshots.length - 1];
  const previous = snapshots.length > 1 ? snapshots[snapshots.length - 2] : null;

  const monthlyRate = monthlyRateFromAnnual(goal.expected_annual_return);
  const monthsToTarget = Math.max(
    1,
    Math.round(
      (new Date(goal.target_date).getTime() - new Date().getTime()) /
        (1000 * 60 * 60 * 24 * 30.44),
    ),
  );
  const required = requiredMonthlyContribution(
    goal.target_amount,
    current.net_worth,
    monthlyRate,
    monthsToTarget,
  );

  const curMetrics = deriveSnapshotMetrics({
    totalAssets: current.total_assets,
    totalLiabilities: current.total_liabilities,
    monthlyIncome: current.monthly_income,
    monthlyExpense: current.monthly_expense,
    emergencyFund: current.emergency_fund ?? 0,
    monthlyContribution: current.monthly_contribution,
  });

  // 规则诊断：判断当前瓶颈，AI 只负责表达
  const diagnosis = diagnoseWealthState({
    goal,
    snapshot: current,
    metrics: curMetrics,
    result: calculateWealth({
      targetAmount: goal.target_amount,
      targetYears: Math.max(1, Math.round(monthsToTarget / 12)),
      currentNetWorth: current.net_worth,
      monthlyContribution: goal.monthly_contribution,
      expectedAnnualReturn: goal.expected_annual_return,
      riskLevel: goal.risk_level,
    }),
  });

  // 读取当月成功日记，纳入复盘
  const monthPrefix = current.snapshot_month.slice(0, 7);
  const journals = await findJournals(goal.id).catch(() => []);
  const monthJournals = journals.filter((j) =>
    j.entry_date.startsWith(monthPrefix),
  );

  const netWorthChange = previous
    ? current.net_worth - previous.net_worth
    : 0;

  const metrics = {
    netWorthChange,
    savingsRate: curMetrics.savingsRate,
    targetProgress:
      goal.target_amount > 0 ? current.net_worth / goal.target_amount : 0,
    monthlyRequiredContribution: required,
    monthlyGap: Math.max(0, required - current.monthly_contribution),
  };

  const payload = await runWithFallback(async () => {
    const { messages } = buildMonthlyReviewPrompt({
      goal,
      current,
      previous,
      metrics,
      diagnosis,
      journals: monthJournals,
    });
    return callAi({ messages, schema: aiReportSchema });
  }, () =>
    fallbackMonthlyReview(goal, current, previous, metrics, diagnosis, monthJournals));

  const report = await createReport({
    user_id: goal.user_id,
    goal_id: goal.id,
    snapshot_id: current.id,
    report_type: "monthly_review",
    title: payload.title,
    summary: payload.summary,
    diagnosis: payload.diagnosis,
    suggestions: payload.suggestions,
    action_items: payload.action_items,
    risk_notes: payload.risk_notes,
    model_name: isAiConfigured
      ? process.env.DEEPSEEK_MODEL || "deepseek-chat"
      : "local-fallback",
  });

  // 埋点：AI 月度复盘生成成功
  await logEvent("wealth_ai_report_generated", {
    userId: goal.user_id,
    properties: { report_type: "monthly_review", model: report.model_name },
  }).catch(() => {});

  // 生成下月行动任务：先清除当月旧任务避免堆积，再生成新的
  const month = currentMonth();
  await deleteTasksByMonth(goal.id, month).catch(() => {});
  const priorityTask = diagnosisToTask(diagnosis.priorityAction);
  const supplementalTasks = payload.action_items
    .filter((a) => a.title !== diagnosis.priorityAction.title)
    .slice(0, 2)
    .map((a) => ({
      taskType: (a.type as TaskType) ?? "review",
      title: a.title,
    }));

  await createTasksWithDetails(
    goal.id,
    goal.user_id,
    month,
    [priorityTask, ...supplementalTasks],
  ).catch(() => {});

  return report;
}

/** 诊断优先动作 → 可验收任务（带目标值/当前值/影响说明） */
function diagnosisToTask(action: PriorityAction): ActionTaskInput {
  return {
    taskType: action.taskType,
    title: action.title,
    description: `${action.reason}\n\n影响：${action.impact}`,
    targetValue: action.targetValue ?? null,
    currentValue: action.currentValue ?? 0,
  };
}

/**
 * 统一封装：优先调 AI，失败走 fallback；记录调用日志。
 */
async function runWithFallback(
  aiCall: () => Promise<AiReportPayload>,
  fallback: () => AiReportPayload,
): Promise<AiReportPayload> {
  if (!isAiConfigured) {
    return fallback();
  }
  try {
    const result = await aiCall();
    await logAiRequest("success");
    return result;
  } catch (err) {
    await logAiRequest("error", err instanceof Error ? err.message : "unknown");
    return fallback();
  }
}

async function logAiRequest(status: string, errorMessage?: string) {
  try {
    const supabase = createServiceClient();
    await supabase.from("ai_requests").insert({
      app_key: APP_KEY,
      feature_key: "wealth_ai",
      provider: "deepseek",
      model: process.env.DEEPSEEK_MODEL || "deepseek-chat",
      status,
      error_message: errorMessage ?? null,
    });
  } catch {
    // 日志失败不影响主流程
  }
}

export type { ReportType };
