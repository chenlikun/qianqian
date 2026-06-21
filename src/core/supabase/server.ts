import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabasePublishableKey);
}

/** 与 supabase ssr 的 CookieOptions (Partial<CookieSerializeOptions>) 兼容 */
type CookieOptions = {
  path?: string;
  maxAge?: number;
  domain?: string;
  secure?: boolean;
  httpOnly?: boolean;
  sameSite?: boolean | "lax" | "strict" | "none";
};

/**
 * 创建服务端 Supabase client（携带用户 cookie，受 RLS 约束）。
 * 用于 Server Components / Route Handlers / Server Actions。
 *
 * 不使用 Database 泛型（supabase-js 在当前版本下泛型推导异常），
 * 行类型在 repository 层通过 select().returns<T>() 显式指定，保持安全。
 */
export async function createClient() {
  const cookieStore = await cookies();

  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error("Supabase 环境变量未配置");
  }

  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: {
          name: string;
          value: string;
          options: CookieOptions;
        }[],
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // 在 Server Component 中调用 set 会被忽略，无需处理。
        }
      },
    },
  });
}

/**
 * 创建 secret key client（绕过 RLS）。
 * 仅用于服务端：AI 调用日志写入、批量操作。
 * 绝不要暴露到客户端。
 */
export function createServiceClient() {
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error("Supabase secret key 未配置");
  }
  return createSupabaseClient(supabaseUrl, supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
