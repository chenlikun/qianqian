import { createServiceClient } from "@/core/supabase/server";

/**
 * 用户行为埋点事件名。
 * 对应产品文档 product-experience-iteration.md 10.1 节的核心漏斗。
 */
export type WealthEventName =
  | "wealth_calculator_started"
  | "wealth_calculation_completed"
  | "wealth_goal_saved"
  | "wealth_snapshot_created"
  | "wealth_ai_report_generated"
  | "wealth_task_completed"
  | "wealth_journal_created"
  | "wealth_monthly_returned";

/** 事件展示名（统计页用） */
export const EVENT_LABEL: Record<WealthEventName, string> = {
  wealth_calculator_started: "开始测算",
  wealth_calculation_completed: "完成测算",
  wealth_goal_saved: "保存目标",
  wealth_snapshot_created: "创建快照",
  wealth_ai_report_generated: "生成报告",
  wealth_task_completed: "完成任务",
  wealth_journal_created: "记录日记",
  wealth_monthly_returned: "次月回访",
};

/** 漏斗顺序 */
export const FUNNEL_ORDER: WealthEventName[] = [
  "wealth_calculator_started",
  "wealth_calculation_completed",
  "wealth_goal_saved",
  "wealth_snapshot_created",
  "wealth_ai_report_generated",
  "wealth_task_completed",
  "wealth_journal_created",
  "wealth_monthly_returned",
];

const APP_KEY = "qianqian-wealth";

/**
 * 服务端写入用户行为事件到 events 表（service role，绕过 RLS）。
 * 失败静默，绝不影响主流程。不传 userId 时 user_id 为 null。
 * properties 只存非敏感的业务属性（如 report_type），不存任何财务金额。
 */
export async function logEvent(
  eventName: WealthEventName,
  options?: {
    userId?: string | null;
    properties?: Record<string, unknown>;
  },
): Promise<void> {
  try {
    const supabase = createServiceClient();
    await supabase.from("events").insert({
      app_key: APP_KEY,
      event_name: eventName,
      user_id: options?.userId ?? null,
      properties: options?.properties ?? {},
    });
  } catch {
    // 埋点失败不影响任何业务流程
  }
}
