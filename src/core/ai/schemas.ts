import { z } from "zod";

/** AI 报告载荷：与文档 10.4 / 10.6 输出格式一致 */
export const aiReportSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  diagnosis: z.string().min(1),
  suggestions: z.array(z.string()).min(1).max(6),
  action_items: z
    .array(
      z.object({
        type: z.string(),
        title: z.string().min(1),
      }),
    )
    .min(1)
    .max(5),
  risk_notes: z.string().min(1),
});

export type AiReportPayload = z.infer<typeof aiReportSchema>;
