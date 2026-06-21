import { SiteHeader } from "@/shared/components/site-header";
import { SiteFooter } from "@/shared/components/site-footer";
import { AuthForm } from "@/features/auth/components/auth-form";
import { isSupabaseConfigured } from "@/core/supabase/server";
import { AlertTriangle } from "lucide-react";

interface LoginPageProps {
  searchParams: Promise<{
    redirect?: string;
    error?: string;
    error_description?: string;
  }>;
}

/** 把 OAuth / 换码错误码翻译成用户可读的中文文案 */
function resolveErrorMessage(
  error?: string,
  errorDescription?: string,
): string | null {
  if (!error) return null;
  if (errorDescription) return errorDescription;
  const map: Record<string, string> = {
    auth_failed: "登录失败，请重试。",
    access_denied: "已取消 Google 授权。",
    "invalid_request": "登录请求无效，请重试。",
  };
  return map[error] ?? "登录失败，请重试。";
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { redirect, error, error_description } = await searchParams;
  const configured = isSupabaseConfigured();
  const errorMessage = resolveErrorMessage(error, error_description);

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-5 py-16">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <h1 className="font-display text-[var(--text-display)] text-[var(--color-ink)]">
              登录保存你的目标
            </h1>
            <p className="mt-2 text-sm text-[var(--color-ink-faint)]">
              登录后即可保存财富目标，进入专属仪表盘。
            </p>
          </div>

          {errorMessage && (
            <div className="mb-5 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-danger)]/30 bg-[oklch(94%_0.04_28)] p-3.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-danger)]" />
              <p className="text-xs leading-relaxed text-[var(--color-ink-soft)]">
                {errorMessage}
              </p>
            </div>
          )}

          {!configured && (
            <div className="mb-5 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-warning)]/30 bg-[oklch(94%_0.05_55)] p-3.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-warning)]" />
              <p className="text-xs leading-relaxed text-[var(--color-ink-soft)]">
                登录服务尚未配置。请在 <code>.env.local</code> 中填写
                Supabase 凭证并执行数据库 migration 后再使用登录。
              </p>
            </div>
          )}

          <AuthForm redirectPath={redirect} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
