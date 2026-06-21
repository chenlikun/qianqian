import { requireUser } from "@/core/auth/session";
import {
  findActiveGoal,
  findLatestSnapshot,
  findLatestReport,
  findTasks,
  findReports,
  findSnapshots,
} from "@/features/wealth/repositories/wealth-repository";
import { calculateWealth, deriveSnapshotMetrics } from "@/features/wealth/calculators/wealth";
import { diagnoseWealthState } from "@/features/wealth/calculators/diagnosis";
import type { DiagnosisResult } from "@/features/wealth/calculators/diagnosis";
import { logEvent } from "@/core/analytics/events";
import type { CalculatorResult } from "@/features/wealth/schemas/calculator";
import { currentMonth } from "@/shared/utils/format";
import type {
  WealthGoal,
  WealthFinancialSnapshot,
  WealthAiReport,
  WealthActionTask,
} from "@/core/supabase/database.types";

export interface DashboardData {
  goal: WealthGoal | null;
  snapshot: WealthFinancialSnapshot | null;
  previousSnapshot: WealthFinancialSnapshot | null;
  latestReport: WealthAiReport | null;
  hasMonthlyReport: boolean;
  tasks: WealthActionTask[];
  result: CalculatorResult | null;
  diagnosis: DiagnosisResult | null;
}

export async function loadDashboard(): Promise<DashboardData> {
  const user = await requireUser();
  const goal = await findActiveGoal(user.id);

  if (!goal) {
    return {
      goal: null,
      snapshot: null,
      previousSnapshot: null,
      latestReport: null,
      hasMonthlyReport: false,
      tasks: [],
      result: null,
      diagnosis: null,
    };
  }

  const [snapshot, latestReport, monthlyReports, tasks, snapshots] =
    await Promise.all([
      findLatestSnapshot(goal.id),
      findLatestReport(goal.id, "initial_analysis"),
      findReports(goal.id, "monthly_review"),
      findTasks(goal.id, currentMonth()),
      findSnapshots(goal.id),
    ]);

  const previousSnapshot =
    snapshots.length >= 2 ? snapshots[snapshots.length - 2] : null;

  // 有快照用快照净资产，无快照回退到目标创建时的初始净资产。
  // 保证新目标（尚未填快照）仪表盘也有完整测算，而非全部「—」。
  const currentNetWorth = snapshot ? snapshot.net_worth : goal.initial_net_worth;
  const result = calculateWealth({
    targetAmount: goal.target_amount,
    targetYears: Math.max(
      1,
      Math.round(
        (new Date(goal.target_date).getTime() - new Date().getTime()) /
          (1000 * 60 * 60 * 24 * 365),
      ),
    ),
    currentNetWorth,
    monthlyContribution: goal.monthly_contribution,
    expectedAnnualReturn: goal.expected_annual_return,
    riskLevel: goal.risk_level,
  });

  // 规则诊断：有快照才能诊断真实瓶颈；无快照返回 null（页面显示引导填写）
  let diagnosis: DiagnosisResult | null = null;
  if (snapshot) {
    const metrics = deriveSnapshotMetrics({
      totalAssets: snapshot.total_assets,
      totalLiabilities: snapshot.total_liabilities,
      monthlyIncome: snapshot.monthly_income,
      monthlyExpense: snapshot.monthly_expense,
      emergencyFund: snapshot.emergency_fund ?? 0,
      monthlyContribution: snapshot.monthly_contribution,
    });
    diagnosis = diagnoseWealthState({
      goal,
      snapshot,
      metrics,
      result,
    });
  }

  // 埋点：次月回访（已有快照且已生成过月度复盘，本月再次访问仪表盘）
  if (snapshot && monthlyReports.length > 0) {
    await logEvent("wealth_monthly_returned", { userId: user.id }).catch(() => {});
  }

  return {
    goal,
    snapshot,
    previousSnapshot,
    latestReport,
    hasMonthlyReport: monthlyReports.length > 0,
    tasks,
    result,
    diagnosis,
  };
}
