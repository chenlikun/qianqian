-- =====================================================================
-- 钱钱 · 优化：目标数据贯通 + 快照收支明细
-- 增量执行（在 0001_init.sql 之后），在 Supabase SQL Editor 运行即可。
-- =====================================================================

-- ---------------------------------------------------------------------
-- 需求1：wealth_goals 增加初始资产/负债拆分列（可空，兼容旧目标）
-- 测算页改为采集「总资产」「总负债」，净资产 = 资产 − 负债 派生。
-- 保留 initial_net_worth 供仪表盘无快照时回退与 AI 首次分析使用。
-- ---------------------------------------------------------------------
alter table public.wealth_goals
  add column if not exists initial_total_assets numeric,
  add column if not exists initial_total_liabilities numeric;

-- 旧目标回填：有 initial_net_worth 但无拆分时，资产 = 净资产、负债 = 0
update public.wealth_goals
  set initial_total_assets = initial_net_worth,
      initial_total_liabilities = 0
  where initial_total_assets is null
    and initial_net_worth is not null;

-- ---------------------------------------------------------------------
-- 需求2：快照表增加收支明细 jsonb 列
-- 用户在快照页录入收支明细项（分类 + 标签 + 金额），系统汇总成
-- monthly_income / monthly_expense 落库（趋势分析与 AI 用）。
-- 明细仅当月展示与回填，跟随快照行原子写入，无需新触发器/RLS/索引。
-- line_items 结构：[{type:"income"|"expense", category, label, amount}]
-- ---------------------------------------------------------------------
alter table public.wealth_financial_snapshots
  add column if not exists line_items jsonb not null default '[]'::jsonb;
