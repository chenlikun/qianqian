import { createClient } from "@/core/supabase/server";
import type {
  WealthGoal,
  WealthFinancialSnapshot,
  WealthAiReport,
  WealthActionTask,
  WealthSuccessJournal,
  ReportType,
  TaskType,
  ActionItem,
  Profile,
} from "@/core/supabase/database.types";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

// =====================================================================
// Goals
// =====================================================================

export async function findGoalsByUser(userId: string): Promise<WealthGoal[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wealth_goals")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .returns<WealthGoal[]>();
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function findGoalById(
  goalId: string,
  userId: string,
): Promise<WealthGoal | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wealth_goals")
    .select("*")
    .eq("id", goalId)
    .eq("user_id", userId)
    .returns<WealthGoal>()
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function findActiveGoal(
  userId: string,
): Promise<WealthGoal | null> {
  const goals = await findGoalsByUser(userId);
  return goals.find((g) => g.status === "active") ?? goals[0] ?? null;
}

type GoalInsert = Omit<
  WealthGoal,
  "id" | "created_at" | "updated_at" | "user_id"
>;

export async function createGoal(
  input: GoalInsert,
  userId: string,
): Promise<WealthGoal> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wealth_goals")
    .insert({ ...input, user_id: userId })
    .select("*")
    .returns<WealthGoal>()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateGoal(
  goalId: string,
  userId: string,
  patch: Partial<WealthGoal>,
): Promise<WealthGoal> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wealth_goals")
    .update(patch)
    .eq("id", goalId)
    .eq("user_id", userId)
    .select("*")
    .returns<WealthGoal>()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteGoal(
  goalId: string,
  userId: string,
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("wealth_goals")
    .delete()
    .eq("id", goalId)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
}

// =====================================================================
// Snapshots
// =====================================================================

export async function findSnapshots(
  goalId: string,
): Promise<WealthFinancialSnapshot[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wealth_financial_snapshots")
    .select("*")
    .eq("goal_id", goalId)
    .order("snapshot_month", { ascending: true })
    .returns<WealthFinancialSnapshot[]>();
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function findLatestSnapshot(
  goalId: string,
): Promise<WealthFinancialSnapshot | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wealth_financial_snapshots")
    .select("*")
    .eq("goal_id", goalId)
    .order("snapshot_month", { ascending: false })
    .limit(1)
    .returns<WealthFinancialSnapshot[]>()
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

type SnapshotInsert = Omit<
  WealthFinancialSnapshot,
  "id" | "created_at" | "updated_at"
>;

export async function upsertSnapshot(
  input: SnapshotInsert,
): Promise<WealthFinancialSnapshot> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wealth_financial_snapshots")
    .upsert(input, {
      onConflict: "user_id,goal_id,snapshot_month",
    })
    .select("*")
    .returns<WealthFinancialSnapshot>()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

// =====================================================================
// AI Reports
// =====================================================================

export async function findReports(
  goalId: string,
  reportType?: ReportType,
): Promise<WealthAiReport[]> {
  const supabase = await createClient();
  let query = supabase
    .from("wealth_ai_reports")
    .select("*")
    .eq("goal_id", goalId)
    .order("created_at", { ascending: false });
  if (reportType) query = query.eq("report_type", reportType);
  const { data, error } = await query.returns<WealthAiReport[]>();
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function findLatestReport(
  goalId: string,
  reportType: ReportType,
): Promise<WealthAiReport | null> {
  const reports = await findReports(goalId, reportType);
  return reports[0] ?? null;
}

type ReportInsert = Omit<WealthAiReport, "id" | "created_at">;

export async function createReport(
  input: ReportInsert,
): Promise<WealthAiReport> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wealth_ai_reports")
    .insert(input)
    .select("*")
    .returns<WealthAiReport>()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

// =====================================================================
// Action Tasks
// =====================================================================

export async function findTasks(
  goalId: string,
  month?: string,
): Promise<WealthActionTask[]> {
  const supabase = await createClient();
  let query = supabase
    .from("wealth_action_tasks")
    .select("*")
    .eq("goal_id", goalId)
    .order("created_at", { ascending: true });
  if (month) query = query.eq("month", month);
  const { data, error } = await query.returns<WealthActionTask[]>();
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createTasksFromActionItems(
  goalId: string,
  userId: string,
  month: string,
  items: ActionItem[],
): Promise<WealthActionTask[]> {
  if (items.length === 0) return [];
  const supabase = await createClient();
  const rows = items.map((item) => ({
    goal_id: goalId,
    user_id: userId,
    month,
    task_type: (item.type as TaskType) ?? "review",
    title: item.title,
    is_completed: false,
  }));
  const { data, error } = await supabase
    .from("wealth_action_tasks")
    .insert(rows)
    .select("*")
    .returns<WealthActionTask[]>();
  if (error) throw new Error(error.message);
  return data ?? [];
}

/** 可验收任务输入：带描述、目标值、当前值、影响说明 */
export interface ActionTaskInput {
  taskType: TaskType;
  title: string;
  description?: string | null;
  targetValue?: number | null;
  currentValue?: number | null;
}

/**
 * 创建可验收任务（带目标值/当前值/描述/影响）。
 * 用于把诊断结果的 priorityAction 转为「行为合约」式任务。
 */
export async function createTasksWithDetails(
  goalId: string,
  userId: string,
  month: string,
  tasks: ActionTaskInput[],
): Promise<WealthActionTask[]> {
  if (tasks.length === 0) return [];
  const supabase = await createClient();
  const rows = tasks.map((t) => ({
    goal_id: goalId,
    user_id: userId,
    month,
    task_type: t.taskType,
    title: t.title,
    description: t.description ?? null,
    target_value: t.targetValue ?? null,
    current_value: t.currentValue ?? 0,
    is_completed: false,
  }));
  const { data, error } = await supabase
    .from("wealth_action_tasks")
    .insert(rows)
    .select("*")
    .returns<WealthActionTask[]>();
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function updateTaskCompletion(
  taskId: string,
  userId: string,
  isCompleted: boolean,
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("wealth_action_tasks")
    .update({ is_completed: isCompleted })
    .eq("id", taskId)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
}

/**
 * 删除某目标某月的全部行动任务。
 * 月度复盘重新生成任务前调用，避免同月任务重复堆积。
 */
export async function deleteTasksByMonth(
  goalId: string,
  month: string,
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("wealth_action_tasks")
    .delete()
    .eq("goal_id", goalId)
    .eq("month", month);
  if (error) throw new Error(error.message);
}

// =====================================================================
// Journals
// =====================================================================

export async function findJournals(
  goalId: string,
): Promise<WealthSuccessJournal[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wealth_success_journals")
    .select("*")
    .eq("goal_id", goalId)
    .order("entry_date", { ascending: false })
    .returns<WealthSuccessJournal[]>();
  if (error) throw new Error(error.message);
  return data ?? [];
}

type JournalInsert = Omit<WealthSuccessJournal, "id" | "created_at">;

export async function createJournal(
  input: JournalInsert,
): Promise<WealthSuccessJournal> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wealth_success_journals")
    .insert(input)
    .select("*")
    .returns<WealthSuccessJournal>()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteJournal(
  journalId: string,
  userId: string,
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("wealth_success_journals")
    .delete()
    .eq("id", journalId)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
}

// =====================================================================
// Profile
// =====================================================================

export async function findProfile(userId: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .returns<Profile>()
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

// 内部类型别名，供 ai-service 等 import 复用
export type { SupabaseClient };
