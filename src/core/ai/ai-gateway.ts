import { z } from "zod";
import type { AiReportPayload } from "./schemas";

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const DEEPSEEK_BASE_URL =
  process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com";
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL || "deepseek-chat";

export const isAiConfigured = Boolean(DEEPSEEK_API_KEY);

interface ChatMessage {
  role: "system" | "user";
  content: string;
}

interface CallOptions {
  messages: ChatMessage[];
  /** 期望的 JSON schema，用于校验输出 */
  schema: z.ZodType<AiReportPayload>;
  /** 重试次数 */
  retries?: number;
}

/**
 * 调用 DeepSeek 生成结构化 JSON。
 * 失败时抛错，由调用方走 fallback。
 */
export async function callAi({
  messages,
  schema,
  retries = 1,
}: CallOptions): Promise<AiReportPayload> {
  if (!DEEPSEEK_API_KEY) {
    throw new Error("DEEPSEEK_API_KEY 未配置");
  }

  const systemPrompt =
    messages.find((m) => m.role === "system")?.content ??
    "你是财富目标教练，输出严格的 JSON。";

  const lastUser = [...messages].reverse().find((m) => m.role === "user");

  let lastError: unknown = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
        },
        body: JSON.stringify({
          model: DEEPSEEK_MODEL,
          messages: [
            { role: "system", content: systemPrompt },
            ...(lastUser ? [lastUser] : []),
          ],
          response_format: { type: "json_object" },
          temperature: 0.6,
          max_tokens: 1200,
        }),
        cache: "no-store",
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`DeepSeek HTTP ${res.status}: ${text.slice(0, 200)}`);
      }

      const data = await res.json();
      const content: string = data?.choices?.[0]?.message?.content ?? "";

      const parsed = safeJsonParse(content);
      if (!parsed.ok) {
        throw new Error("AI 输出非合法 JSON");
      }

      const validated = schema.safeParse(parsed.value);
      if (!validated.success) {
        throw new Error(
          `AI 输出不符合 schema: ${validated.error.issues
            .slice(0, 2)
            .map((i) => i.path.join(".") + " " + i.message)
            .join("; ")}`,
        );
      }

      return validated.data;
    } catch (err) {
      lastError = err;
      if (attempt < retries) continue;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("AI 调用失败");
}

function safeJsonParse(raw: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch {
    // 尝试提取首个 JSON 对象
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return { ok: true, value: JSON.parse(match[0]) };
      } catch {
        return { ok: false };
      }
    }
    return { ok: false };
  }
}
