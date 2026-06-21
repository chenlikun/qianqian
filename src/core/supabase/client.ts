import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  if (typeof window !== "undefined") {
    console.warn(
      "[supabase] 未配置 NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY，登录与持久化功能不可用。",
    );
  }
}

export function createClient() {
  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error("Supabase 环境变量未配置");
  }
  // 不使用 Database 泛型（supabase-js 类型推导异常），行类型在调用方用 returns<T>() 指定
  return createBrowserClient(supabaseUrl, supabasePublishableKey);
}

/** 是否已配置 Supabase（用于 UI 降级判断） */
export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabasePublishableKey,
);
