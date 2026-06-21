"use client";

import * as React from "react";
import { createClient } from "@/core/supabase/client";
import { isSupabaseConfiguredClient } from "@/core/supabase/client-config";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { useToast } from "@/shared/components/ui/toast";
import { Mail, Loader2 } from "lucide-react";

export function AuthForm({ redirectPath }: { redirectPath?: string }) {
  const { toast } = useToast();
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState<"email" | "google" | null>(null);
  const [sent, setSent] = React.useState(false);

  function buildRedirectTo(): string {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    return `${origin}/auth/callback${
      redirectPath ? `?redirect=${encodeURIComponent(redirectPath)}` : ""
    }`;
  }

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!isSupabaseConfiguredClient()) {
      toast("登录服务未配置", "error");
      return;
    }
    setLoading("email");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: buildRedirectTo() },
      });
      if (error) throw error;
      setSent(true);
      toast("登录链接已发送到邮箱", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "发送失败", "error");
    } finally {
      setLoading(null);
    }
  }

  async function handleGoogle() {
    if (!isSupabaseConfiguredClient()) {
      toast("登录服务未配置", "error");
      return;
    }
    setLoading("google");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: buildRedirectTo() },
      });
      if (error) throw error;
    } catch (err) {
      toast(err instanceof Error ? err.message : "Google 登录失败", "error");
      setLoading(null);
    }
  }

  if (sent) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-card)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-accent-soft)]">
          <Mail className="h-5 w-5 text-[var(--color-accent-deep)]" />
        </div>
        <h2 className="mt-4 font-display text-lg text-[var(--color-ink)]">
          请查收邮件
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-faint)]">
          我们已向 <strong className="text-[var(--color-ink-soft)]">{email}</strong>{" "}
          发送了登录链接。点击邮件中的按钮即可登录，链接 1 小时内有效。
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)] sm:p-8">
      <Button
        variant="outline"
        size="lg"
        className="w-full"
        onClick={handleGoogle}
        disabled={loading !== null}
      >
        {loading === "google" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <GoogleIcon />
        )}
        使用 Google 登录
      </Button>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-[var(--color-line)]" />
        <span className="text-xs text-[var(--color-ink-faint)]">或</span>
        <span className="h-px flex-1 bg-[var(--color-line)]" />
      </div>

      <form onSubmit={handleEmail} className="space-y-3">
        <div className="grid gap-1.5">
          <Label htmlFor="email">邮箱</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={loading !== null || !email}
        >
          {loading === "email" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Mail className="h-4 w-4" />
          )}
          发送登录链接
        </Button>
      </form>

      <p className="mt-4 text-center text-xs text-[var(--color-ink-faint)]">
        登录即表示同意用邮箱接收验证链接，我们不存储密码。
      </p>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}
