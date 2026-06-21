import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/core/supabase/server";

/** 只允许跳转到站内 wealth 区，避免开放重定向与登录页死循环 */
function safeRedirect(path: string | null): string {
  const target = path ?? "/wealth/dashboard";
  if (target.startsWith("/wealth/")) return target;
  return "/wealth/dashboard";
}

/** 拼接登录页错误跳转 URL */
function redirectToLogin(
  origin: string,
  error: string,
  errorDescription?: string | null,
  redirect?: string,
): NextResponse {
  const params = new URLSearchParams({ error });
  if (errorDescription) params.set("error_description", errorDescription);
  if (redirect) params.set("redirect", redirect);
  return NextResponse.redirect(`${origin}/auth/login?${params.toString()}`);
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const redirect = safeRedirect(searchParams.get("redirect"));

  // OAuth provider 直接回跳带的错误（用户取消授权、白名单未配置等）
  const providerError = searchParams.get("error");
  const providerErrorDescription = searchParams.get("error_description");
  if (providerError) {
    return redirectToLogin(
      origin,
      providerError,
      providerErrorDescription,
      redirect,
    );
  }

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${origin}${redirect}`);
      }
      // 换码失败，透传具体错误信息
      return redirectToLogin(origin, "auth_failed", error.message, redirect);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "unknown";
      return redirectToLogin(origin, "auth_failed", msg, redirect);
    }
  }

  // 无 code 无 error，统一提示
  return redirectToLogin(origin, "auth_failed", "未收到登录凭证，请重试", redirect);
}
