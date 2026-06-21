import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/**
 * 刷新 Supabase session，并对 /wealth 下需登录路由做守卫。
 */
export async function updateSession(request: NextRequest) {
  // 未配置 Supabase 时直接放行，让页面层降级
  if (!supabaseUrl || !supabasePublishableKey) {
    return NextResponse.next();
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: {
          name: string;
          value: string;
          options: Record<string, unknown>;
        }[],
      ) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          supabaseResponse = NextResponse.next({ request });
          supabaseResponse.cookies.set(
            name,
            value,
            options as { path?: string; maxAge?: number; domain?: string; secure?: boolean; httpOnly?: boolean; sameSite?: "lax" | "strict" | "none" },
          );
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  // 整个 /wealth/ 区都需登录（仪表盘、快照、报告、日记、任务、设置、保存目标）
  const isProtected = path.startsWith("/wealth/");

  // 已登录用户访问登录页 → 跳转仪表盘
  if (user && path.startsWith("/auth/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/wealth/dashboard";
    return NextResponse.redirect(url);
  }

  // 未登录访问受保护页 → 跳转登录
  if (!user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.searchParams.set("redirect", path);
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
