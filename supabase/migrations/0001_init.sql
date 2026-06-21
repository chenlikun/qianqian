-- =====================================================================
-- 钱钱 · AI 财富目标教练 —— 数据库初始化
-- 在 Supabase 项目 SQL Editor 中执行本文件。
-- 包含：通用表 + 理财业务表 + 触发器 + RLS 策略。
-- =====================================================================

-- 扩展：生成 UUID
create extension if not exists "pgcrypto";

-- =====================================================================
-- 通用表
-- =====================================================================

-- 用户资料：随 auth.users 自动创建
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  avatar_url text,
  locale text default 'zh-CN',
  timezone text default 'Asia/Shanghai',
  currency text default 'CNY',
  onboarding_completed boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 产品事件埋点
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  anonymous_id text,
  app_key text not null default 'qianqian-wealth',
  event_name text not null,
  properties jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

-- AI 调用日志（服务端 service role 写入）
create table if not exists public.ai_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  app_key text not null default 'qianqian-wealth',
  feature_key text not null,
  provider text not null,
  model text not null,
  input_tokens integer,
  output_tokens integer,
  cost_estimate numeric,
  status text not null,
  error_message text,
  created_at timestamptz default now()
);

-- =====================================================================
-- 理财业务表
-- =====================================================================

-- 财富目标
create table if not exists public.wealth_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount numeric not null check (target_amount > 0),
  target_date date not null,
  initial_net_worth numeric default 0,
  monthly_contribution numeric default 0,
  expected_annual_return numeric default 0.06,
  risk_level text default 'balanced' check (risk_level in ('conservative','balanced','aggressive')),
  motivation text,
  status text default 'active' check (status in ('active','archived','completed')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 月度财务快照：每目标每月最多一条
create table if not exists public.wealth_financial_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.wealth_goals(id) on delete cascade,
  snapshot_month date not null,
  total_assets numeric not null default 0,
  total_liabilities numeric not null default 0,
  net_worth numeric not null default 0,
  monthly_income numeric not null default 0,
  monthly_expense numeric not null default 0,
  monthly_surplus numeric not null default 0,
  monthly_contribution numeric not null default 0,
  emergency_fund numeric default 0,
  investment_assets numeric default 0,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, goal_id, snapshot_month)
);

-- AI 报告
create table if not exists public.wealth_ai_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.wealth_goals(id) on delete cascade,
  snapshot_id uuid references public.wealth_financial_snapshots(id) on delete set null,
  report_type text not null check (report_type in ('initial_analysis','monthly_review','quarterly_review','journal_summary')),
  title text not null,
  summary text not null,
  diagnosis text,
  suggestions jsonb default '[]'::jsonb,
  action_items jsonb default '[]'::jsonb,
  risk_notes text,
  model_name text,
  created_at timestamptz default now()
);

-- 成功日记
create table if not exists public.wealth_success_journals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.wealth_goals(id) on delete cascade,
  entry_date date not null,
  category text not null check (category in ('income_growth','saving','investment_discipline','learning','confidence')),
  content text not null,
  ai_reflection text,
  created_at timestamptz default now()
);

-- 行动任务
create table if not exists public.wealth_action_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.wealth_goals(id) on delete cascade,
  month date not null,
  task_type text not null check (task_type in ('saving','expense_control','income_growth','investment_discipline','learning','review')),
  title text not null,
  description text,
  target_value numeric,
  current_value numeric default 0,
  is_completed boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- =====================================================================
-- 索引
-- =====================================================================
create index if not exists idx_wealth_goals_user on public.wealth_goals(user_id);
create index if not exists idx_wealth_snapshots_goal_month on public.wealth_financial_snapshots(goal_id, snapshot_month desc);
create index if not exists idx_wealth_reports_goal on public.wealth_ai_reports(goal_id, created_at desc);
create index if not exists idx_wealth_journals_goal on public.wealth_success_journals(goal_id, entry_date desc);
create index if not exists idx_wealth_tasks_goal on public.wealth_action_tasks(goal_id, month desc);
create index if not exists idx_events_user on public.events(user_id, created_at desc);

-- =====================================================================
-- 触发器：注册新用户时自动创建 profile
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at 自动维护
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_goals_updated on public.wealth_goals;
create trigger trg_goals_updated before update on public.wealth_goals
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_snapshots_updated on public.wealth_financial_snapshots;
create trigger trg_snapshots_updated before update on public.wealth_financial_snapshots
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_tasks_updated on public.wealth_action_tasks;
create trigger trg_tasks_updated before update on public.wealth_action_tasks
  for each row execute function public.touch_updated_at();

-- =====================================================================
-- RLS：开启所有用户数据表
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.ai_requests enable row level security;
alter table public.wealth_goals enable row level security;
alter table public.wealth_financial_snapshots enable row level security;
alter table public.wealth_ai_reports enable row level security;
alter table public.wealth_success_journals enable row level security;
alter table public.wealth_action_tasks enable row level security;

-- profiles：用户只能读写自己的资料
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- events：用户可读自己的；前端不直接写（服务端写）
drop policy if exists "events_select_own" on public.events;
create policy "events_select_own" on public.events
  for select using (auth.uid() = user_id);

-- ai_requests：用户不可直接读写（服务端 service role 写入）
-- 默认无 policy 即拒绝匿名/普通用户访问。

-- 通用业务表策略生成
do $$
declare
  t text;
begin
  foreach t in array array[
    'wealth_goals',
    'wealth_financial_snapshots',
    'wealth_ai_reports',
    'wealth_success_journals',
    'wealth_action_tasks'
  ]
  loop
    execute format('drop policy if exists "%1$s_select_own" on public.%1$s;', t);
    execute format('create policy "%1$s_select_own" on public.%1$s for select using (auth.uid() = user_id);', t);

    execute format('drop policy if exists "%1$s_insert_own" on public.%1$s;', t);
    execute format('create policy "%1$s_insert_own" on public.%1$s for insert with check (auth.uid() = user_id);', t);

    execute format('drop policy if exists "%1$s_update_own" on public.%1$s;', t);
    execute format('create policy "%1$s_update_own" on public.%1$s for update using (auth.uid() = user_id) with check (auth.uid() = user_id);', t);

    execute format('drop policy if exists "%1$s_delete_own" on public.%1$s;', t);
    execute format('create policy "%1$s_delete_own" on public.%1$s for delete using (auth.uid() = user_id);', t);
  end loop;
end;
$$;
