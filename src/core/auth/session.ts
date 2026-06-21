import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/core/supabase/server";
import { findProfile } from "@/features/wealth/repositories/wealth-repository";
import type { Profile } from "@/core/supabase/database.types";

/**
 * 获取当前登录用户，未登录或 Supabase 未配置返回 null（不抛错）。
 */
export async function getCurrentUser() {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user;
  } catch {
    return null;
  }
}

/**
 * 获取当前用户资料。
 */
export async function getProfile(): Promise<Profile | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  return findProfile(user.id);
}

/**
 * 要求登录：未登录则跳转登录页。
 * 用于受保护页面的 Server Component 顶部。
 */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth/login");
  }
  return user;
}
