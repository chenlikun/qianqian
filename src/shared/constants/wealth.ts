/**
 * 全站共享的财富领域常量与枚举映射。
 */

export type RiskLevel = "conservative" | "balanced" | "aggressive";

export const RISK_LEVEL_LABEL: Record<RiskLevel, string> = {
  conservative: "稳健",
  balanced: "平衡",
  aggressive: "进取",
};

export const RISK_LEVEL_DESC: Record<RiskLevel, string> = {
  conservative: "优先控制回撤，预期收益适中",
  balanced: "兼顾增长与波动，长期持有",
  aggressive: "承担更高波动以追求长期增长",
};

/** 预设年化收益率选项 */
export const RETURN_PRESETS: ReadonlyArray<{ value: number; label: string }> = [
  { value: 0.03, label: "3%（稳健）" },
  { value: 0.06, label: "6%（平衡）" },
  { value: 0.08, label: "8%（进取）" },
];

/**
 * 由预期年化收益率派生风险偏好，保证两者永远自洽。
 * 收益率是用户真正决策的假设数字，风险偏好是其语义标签。
 * <5% 稳健，5%-7% 平衡，>7% 进取（覆盖自定义值）。
 */
export function riskLevelFromReturn(annualReturn: number): RiskLevel {
  if (annualReturn < 0.05) return "conservative";
  if (annualReturn <= 0.07) return "balanced";
  return "aggressive";
}

/** 行动任务类型 */
export type TaskType =
  | "saving"
  | "expense_control"
  | "income_growth"
  | "investment_discipline"
  | "learning"
  | "review";

export const TASK_TYPE_LABEL: Record<TaskType, string> = {
  saving: "储蓄投入",
  expense_control: "支出控制",
  income_growth: "收入增长",
  investment_discipline: "投资纪律",
  learning: "学习成长",
  review: "复盘",
};

/** 成功日记分类 */
export type JournalCategory =
  | "income_growth"
  | "saving"
  | "investment_discipline"
  | "learning"
  | "confidence";

export const JOURNAL_CATEGORY_LABEL: Record<JournalCategory, string> = {
  income_growth: "赚钱",
  saving: "省钱",
  investment_discipline: "投资纪律",
  learning: "学习",
  confidence: "信心",
};

/** AI 报告类型 */
export type ReportType =
  | "initial_analysis"
  | "monthly_review"
  | "quarterly_review"
  | "journal_summary";

export const REPORT_TYPE_LABEL: Record<ReportType, string> = {
  initial_analysis: "首次目标分析",
  monthly_review: "月度复盘",
  quarterly_review: "阶段诊断",
  journal_summary: "日记总结",
};

/** 目标状态 */
export type GoalStatus = "active" | "archived" | "completed";

export const GOAL_STATUS_LABEL: Record<GoalStatus, string> = {
  active: "进行中",
  archived: "已归档",
  completed: "已达成",
};

/** 全站免责声明 */
export const DISCLAIMER =
  "本产品仅用于财富目标规划、财务测算和行为复盘，不构成投资建议、理财建议或任何金融产品推荐。测算结果基于用户输入和假设收益率，实际结果可能存在差异。";

/** 模拟最大月数：50 年，防止无限循环 */
export const MAX_SIMULATE_MONTHS = 600;

/** 收支明细项类型与结构：与数据库类型一致，统一从此处引用 */
import type {
  LineItem,
  LineItemType,
} from "@/core/supabase/database.types";

export type { LineItem, LineItemType };

export interface LineItemCategory {
  value: string;
  label: string;
}

/** 收入分类预设 */
export const INCOME_CATEGORIES: LineItemCategory[] = [
  { value: "salary", label: "工资收入" },
  { value: "bonus", label: "奖金" },
  { value: "investment", label: "理财收入" },
  { value: "stock", label: "炒股收入" },
  { value: "side_job", label: "副业" },
  { value: "rental", label: "租金收入" },
  { value: "other_income", label: "其他收入" },
];

/** 支出分类预设 */
export const EXPENSE_CATEGORIES: LineItemCategory[] = [
  { value: "rent", label: "房租/房贷" },
  { value: "food", label: "餐饮" },
  { value: "transport", label: "交通" },
  { value: "bills", label: "水电账单" },
  { value: "shopping", label: "购物" },
  { value: "education", label: "教育学习" },
  { value: "entertainment", label: "娱乐" },
  { value: "repayment", label: "还款" },
  { value: "other_expense", label: "其他支出" },
];

/** 根据 type 取对应分类预设 */
export function categoriesForType(
  type: LineItemType,
): LineItemCategory[] {
  return type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

