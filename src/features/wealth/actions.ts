"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/core/auth/session";
import {
  createGoal,
  deleteGoal,
  findActiveGoal,
  findGoalById,
  findSnapshots,
  upsertSnapshot,
  updateTaskCompletion,
  updateGoal,
  createJournal,
  deleteJournal,
} from "@/features/wealth/repositories/wealth-repository";
import {
  generateInitialAnalysis,
  generateMonthlyReview,
} from "@/features/wealth/services/ai-service";
import { calculateWealth } from "@/features/wealth/calculators/wealth";
import { deriveSnapshotMetrics } from "@/features/wealth/calculators/wealth";
import { sumLineItems } from "@/features/wealth/calculators/wealth";
import { currentMonth } from "@/shared/utils/format";
import { isSupabaseConfigured } from "@/core/supabase/server";
import { redirect } from "next/navigation";
import { logEvent } from "@/core/analytics/events";
import type { RiskLevel } from "@/shared/constants/wealth";

// =====================================================================
// 保存财富目标（来自测算页）
// =====================================================================

const saveGoalSchema = z.object({
  name: z.string().min(1, "请填写目标名称").max(40),
  targetAmount: z.number().positive(),
  targetYears: z.number().int().min(1).max(50),
  currentAssets: z.number().min(0),
  currentLiabilities: z.number().min(0),
  monthlyContribution: z.number().min(0),
  expectedAnnualReturn: z.number().min(0).max(0.25),
  riskLevel: z.enum(["conservative", "balanced", "aggressive"]),
  motivation: z.string().max(200).optional(),
});

export async function saveGoalAction(formData: FormData) {
  if (!isSupabaseConfigured()) {
    redirect("/auth/login");
  }

  const parsed = saveGoalSchema.safeParse({
    name: String(formData.get("name") || ""),
    targetAmount: Number(formData.get("targetAmount")),
    targetYears: Number(formData.get("targetYears")),
    currentAssets: Number(formData.get("currentAssets")),
    currentLiabilities: Number(formData.get("currentLiabilities")),
    monthlyContribution: Number(formData.get("monthlyContribution")),
    expectedAnnualReturn: Number(formData.get("expectedAnnualReturn")),
    riskLevel: String(formData.get("riskLevel")),
    motivation: String(formData.get("motivation") || "") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "输入有误" };
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth/login");
  }

  const input = parsed.data;
  const today = new Date();
  const targetDate = new Date(
    today.getFullYear() + input.targetYears,
    today.getMonth(),
    today.getDate(),
  );
  // 净资产 = 资产 − 负债（派生），引擎与 goal.initial_net_worth 均用此值
  const currentNetWorth = input.currentAssets - input.currentLiabilities;

  // 若已有活跃目标则更新，否则新建（MVP 单目标）
  const existing = await findActiveGoal(user.id);
  const result = calculateWealth({
    targetAmount: input.targetAmount,
    targetYears: input.targetYears,
    currentNetWorth,
    monthlyContribution: input.monthlyContribution,
    expectedAnnualReturn: input.expectedAnnualReturn,
    riskLevel: input.riskLevel as RiskLevel,
  });

  const goal = existing
    ? await updateGoal(existing.id, user.id, {
        name: input.name,
        target_amount: input.targetAmount,
        target_date: targetDate.toISOString().slice(0, 10),
        initial_net_worth: currentNetWorth,
        initial_total_assets: input.currentAssets,
        initial_total_liabilities: input.currentLiabilities,
        monthly_contribution: input.monthlyContribution,
        expected_annual_return: input.expectedAnnualReturn,
        risk_level: input.riskLevel as RiskLevel,
        motivation: input.motivation ?? null,
        status: "active",
      })
    : await createGoal(
        {
          name: input.name,
          target_amount: input.targetAmount,
          target_date: targetDate.toISOString().slice(0, 10),
          initial_net_worth: currentNetWorth,
          initial_total_assets: input.currentAssets,
          initial_total_liabilities: input.currentLiabilities,
          monthly_contribution: input.monthlyContribution,
          expected_annual_return: input.expectedAnnualReturn,
          risk_level: input.riskLevel as RiskLevel,
          motivation: input.motivation ?? null,
          status: "active",
        },
        user.id,
      );

  // 首次分析 + 行动任务只在新建目标时生成一次，更新目标不重复生成（避免报告和任务堆积）
  if (!existing) {
    await generateInitialAnalysis({ goal, result }).catch(() => {});
  }

  // 埋点：目标保存成功
  await logEvent("wealth_goal_saved", {
    userId: user.id,
    properties: { is_new: !existing },
  }).catch(() => {});

  revalidatePath("/wealth/dashboard");
  redirect("/wealth/dashboard");
}

// =====================================================================
// 保存月度财务快照
// =====================================================================

const lineItemSchema = z.object({
  type: z.enum(["income", "expense"]),
  category: z.string().min(1),
  label: z.string().min(1),
  amount: z.number().min(0),
});

const snapshotSchema = z.object({
  goalId: z.string().uuid(),
  snapshotMonth: z.string(),
  totalAssets: z.number().min(0),
  totalLiabilities: z.number().min(0),
  monthlyContribution: z.number().min(0),
  emergencyFund: z.number().min(0).default(0),
  investmentAssets: z.number().min(0).default(0),
  lineItems: z.array(lineItemSchema).default([]),
  notes: z.string().max(500).optional(),
});

export async function saveSnapshotAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");

  // lineItems 以 JSON 字符串提交
  let lineItemsRaw: unknown = [];
  try {
    lineItemsRaw = JSON.parse(String(formData.get("lineItems") || "[]"));
  } catch {
    lineItemsRaw = [];
  }

  const parsed = snapshotSchema.safeParse({
    goalId: String(formData.get("goalId")),
    snapshotMonth: String(formData.get("snapshotMonth")) || currentMonth(),
    totalAssets: Number(formData.get("totalAssets")),
    totalLiabilities: Number(formData.get("totalLiabilities")),
    monthlyContribution: Number(formData.get("monthlyContribution")),
    emergencyFund: Number(formData.get("emergencyFund")) || 0,
    investmentAssets: Number(formData.get("investmentAssets")) || 0,
    lineItems: lineItemsRaw,
    notes: String(formData.get("notes") || "") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "输入有误" };
  }

  const input = parsed.data;
  const goal = await findGoalById(input.goalId, user.id);
  if (!goal) return { error: "目标不存在" };

  // 由明细项汇总月收入/月支出（落库供趋势分析与 AI 用）
  const { income: monthlyIncome, expense: monthlyExpense } = sumLineItems(
    input.lineItems,
  );

  const metrics = deriveSnapshotMetrics({
    totalAssets: input.totalAssets,
    totalLiabilities: input.totalLiabilities,
    monthlyIncome,
    monthlyExpense,
    emergencyFund: input.emergencyFund,
    monthlyContribution: input.monthlyContribution,
  });

  await upsertSnapshot({
    user_id: user.id,
    goal_id: input.goalId,
    snapshot_month: input.snapshotMonth,
    total_assets: input.totalAssets,
    total_liabilities: input.totalLiabilities,
    net_worth: metrics.netWorth,
    monthly_income: monthlyIncome,
    monthly_expense: monthlyExpense,
    monthly_surplus: metrics.monthlySurplus,
    monthly_contribution: input.monthlyContribution,
    emergency_fund: input.emergencyFund,
    investment_assets: input.investmentAssets,
    line_items: input.lineItems,
    notes: input.notes ?? null,
  });

  // 埋点：快照保存成功
  await logEvent("wealth_snapshot_created", {
    userId: user.id,
    properties: { line_items_count: input.lineItems.length },
  }).catch(() => {});

  revalidatePath("/wealth/dashboard");
  revalidatePath("/wealth/snapshots");
  redirect("/wealth/dashboard");
}

// =====================================================================
// 生成月度复盘
// =====================================================================

export async function generateReviewAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");

  const goalId = String(formData.get("goalId"));
  const goal = await findGoalById(goalId, user.id);
  if (!goal) return { error: "目标不存在" };

  const snapshots = await findSnapshots(goalId);
  if (snapshots.length === 0) {
    return { error: "请先填写一次财务快照，再生成复盘" };
  }

  try {
    await generateMonthlyReview({ goal });
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "复盘生成失败",
    };
  }

  revalidatePath("/wealth/reports");
  revalidatePath("/wealth/dashboard");
  redirect("/wealth/reports");
}

// =====================================================================
// 行动任务完成切换
// =====================================================================

export async function toggleTaskAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return { error: "未登录" };

  const taskId = String(formData.get("taskId"));
  const isCompleted = formData.get("isCompleted") === "true";
  await updateTaskCompletion(taskId, user.id, !isCompleted);

  // 埋点：仅当任务从未完成变为完成时记录
  if (!isCompleted) {
    await logEvent("wealth_task_completed", { userId: user.id }).catch(() => {});
  }

  revalidatePath("/wealth/dashboard");
  revalidatePath("/wealth/reports");
}

// =====================================================================
// 成功日记
// =====================================================================

const journalSchema = z.object({
  goalId: z.string().uuid(),
  entryDate: z.string(),
  category: z.enum([
    "income_growth",
    "saving",
    "investment_discipline",
    "learning",
    "confidence",
  ]),
  content: z.string().min(1, "请记录一件正向行为").max(500),
});

export async function createJournalAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");

  const parsed = journalSchema.safeParse({
    goalId: String(formData.get("goalId")),
    entryDate: String(formData.get("entryDate")) || new Date().toISOString().slice(0, 10),
    category: String(formData.get("category")),
    content: String(formData.get("content")),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "输入有误" };
  }

  const goal = await findGoalById(parsed.data.goalId, user.id);
  if (!goal) return { error: "目标不存在" };

  await createJournal({
    user_id: user.id,
    goal_id: parsed.data.goalId,
    entry_date: parsed.data.entryDate,
    category: parsed.data.category,
    content: parsed.data.content,
    ai_reflection: null,
  });

  // 埋点：日记创建成功
  await logEvent("wealth_journal_created", {
    userId: user.id,
    properties: { category: parsed.data.category },
  }).catch(() => {});

  revalidatePath("/wealth/journals");
  redirect("/wealth/journals");
}

export async function deleteJournalAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return { error: "未登录" };
  const journalId = String(formData.get("journalId"));
  await deleteJournal(journalId, user.id);
  revalidatePath("/wealth/journals");
}

export async function deleteGoalAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  const goalId = String(formData.get("goalId"));
  await deleteGoal(goalId, user.id);
  revalidatePath("/wealth/dashboard");
  redirect("/wealth/dashboard");
}
