import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logEvent, type WealthEventName } from "@/core/analytics/events";
import { getCurrentUser } from "@/core/auth/session";

const VALID_EVENTS: WealthEventName[] = [
  "wealth_calculator_started",
  "wealth_calculation_completed",
  "wealth_goal_saved",
  "wealth_snapshot_created",
  "wealth_ai_report_generated",
  "wealth_task_completed",
  "wealth_journal_created",
  "wealth_monthly_returned",
];

const bodySchema = z.object({
  eventName: z.string(),
  properties: z.record(z.unknown()).optional(),
});

/**
 * 前端埋点入口：client component 通过 fetch POST 调用，
 * 服务端写入 events 表。fire-and-forget，不阻塞 UI。
 */
export async function POST(request: NextRequest) {
  try {
    const json = await request.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const { eventName, properties } = parsed.data;
    if (!VALID_EVENTS.includes(eventName as WealthEventName)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    // 已登录用户带 user_id，未登录为 null
    const user = await getCurrentUser();
    await logEvent(eventName as WealthEventName, {
      userId: user?.id ?? null,
      properties,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
