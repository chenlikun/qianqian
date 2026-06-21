/**
 * 客户端判断 Supabase 是否配置。
 * 单独抽出，避免在客户端组件中引入会创建 client 的模块。
 */
export function isSupabaseConfiguredClient(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
