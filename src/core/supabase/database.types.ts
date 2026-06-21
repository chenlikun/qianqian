/**
 * Supabase 数据库类型定义。
 * 与 supabase/migrations/0001_init.sql + 0002_goal_split_and_snapshot_line_items.sql 表结构对齐。
 * 取得真实项目凭证后可用 `pnpm db:types` 重新生成覆盖。
 */

export type RiskLevel = "conservative" | "balanced" | "aggressive";
export type GoalStatus = "active" | "archived" | "completed";
export type ReportType =
  | "initial_analysis"
  | "monthly_review"
  | "quarterly_review"
  | "journal_summary";
export type JournalCategory =
  | "income_growth"
  | "saving"
  | "investment_discipline"
  | "learning"
  | "confidence";
export type TaskType =
  | "saving"
  | "expense_control"
  | "income_growth"
  | "investment_discipline"
  | "learning"
  | "review";

/** 收支明细项类型 */
export type LineItemType = "income" | "expense";

export interface LineItem {
  type: LineItemType;
  category: string;
  label: string;
  amount: number;
}

export interface Profile {
  id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  locale: string;
  timezone: string;
  currency: string;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface WealthGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  target_date: string;
  initial_net_worth: number;
  initial_total_assets: number | null;
  initial_total_liabilities: number | null;
  monthly_contribution: number;
  expected_annual_return: number;
  risk_level: RiskLevel;
  motivation: string | null;
  status: GoalStatus;
  created_at: string;
  updated_at: string;
}

export interface WealthFinancialSnapshot {
  id: string;
  user_id: string;
  goal_id: string;
  snapshot_month: string;
  total_assets: number;
  total_liabilities: number;
  net_worth: number;
  monthly_income: number;
  monthly_expense: number;
  monthly_surplus: number;
  monthly_contribution: number;
  emergency_fund: number;
  investment_assets: number;
  line_items: LineItem[];
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ActionItem {
  type: TaskType | string;
  title: string;
}

export interface WealthAiReport {
  id: string;
  user_id: string;
  goal_id: string;
  snapshot_id: string | null;
  report_type: ReportType;
  title: string;
  summary: string;
  diagnosis: string | null;
  suggestions: string[];
  action_items: ActionItem[];
  risk_notes: string | null;
  model_name: string | null;
  created_at: string;
}

export interface WealthSuccessJournal {
  id: string;
  user_id: string;
  goal_id: string;
  entry_date: string;
  category: JournalCategory;
  content: string;
  ai_reflection: string | null;
  created_at: string;
}

export interface WealthActionTask {
  id: string;
  user_id: string;
  goal_id: string;
  month: string;
  task_type: TaskType;
  title: string;
  description: string | null;
  target_value: number | null;
  current_value: number;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { id: string };
        Update: Partial<Profile>;
        Relationships: [];
      };
      wealth_goals: {
        Row: WealthGoal;
        Insert: Omit<WealthGoal, "id" | "created_at" | "updated_at"> &
          Partial<Pick<WealthGoal, "id">>;
        Update: Partial<WealthGoal>;
        Relationships: [];
      };
      wealth_financial_snapshots: {
        Row: WealthFinancialSnapshot;
        Insert: Omit<
          WealthFinancialSnapshot,
          "id" | "created_at" | "updated_at"
        > &
          Partial<Pick<WealthFinancialSnapshot, "id">>;
        Update: Partial<WealthFinancialSnapshot>;
        Relationships: [];
      };
      wealth_ai_reports: {
        Row: WealthAiReport;
        Insert: Omit<WealthAiReport, "id" | "created_at"> &
          Partial<Pick<WealthAiReport, "id">>;
        Update: Partial<WealthAiReport>;
        Relationships: [];
      };
      wealth_success_journals: {
        Row: WealthSuccessJournal;
        Insert: Omit<WealthSuccessJournal, "id" | "created_at"> &
          Partial<Pick<WealthSuccessJournal, "id">>;
        Update: Partial<WealthSuccessJournal>;
        Relationships: [];
      };
      wealth_action_tasks: {
        Row: WealthActionTask;
        Insert: Omit<WealthActionTask, "id" | "created_at" | "updated_at"> &
          Partial<Pick<WealthActionTask, "id">>;
        Update: Partial<WealthActionTask>;
        Relationships: [];
      };
    };
    Views: {
      [key: string]: {
        Row: Record<string, unknown>;
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
    };
    Functions: {
      [key: string]: {
        Args: Record<string, unknown>;
        Returns: unknown;
      };
    };
    Enums: Record<string, string>;
    CompositeTypes: Record<string, unknown>;
  };
}
