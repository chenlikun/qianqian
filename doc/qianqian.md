# AI 财富目标规划 MVP 产品开发文档

> 状态说明：本文是原始 MVP 产品开发文档，包含产品设想、数据模型、功能优先级和开发任务拆解。当前项目已经完成第一个 MVP 的基础开发，实际实现状态请以 [MVP 实现状态盘点](./mvp-implementation-status.md) 为准。后续评估“已实现 / 部分实现 / 未实现”时，不应只看本文中的 checklist。

## 1. 项目概述

### 1.1 产品名称

暂定名称：**财富目标教练**

后续可选名称：

* 钱钱目标
* Goose Wealth
* 财富路线图
* AI 财富教练
* 1000 万计划

### 1.2 产品定位

本产品是一款面向普通用户的 **AI 财富目标规划工具**。

它帮助用户把“我想赚到多少钱”“我想实现财务自由”“我想攒到 1000 万”这类模糊目标，转化为：

1. 可计算的财富目标；
2. 可量化的当前状态；
3. 可追踪的目标进度；
4. 可执行的月度行动；
5. 可持续复盘的 AI 总结。

第一版 MVP 不做投资交易、不做具体金融产品推荐、不做复杂记账，而是聚焦一个核心闭环：

> 创建财富目标 → 填写当前财务情况 → 系统测算目标差距 → AI 总结诊断 → 生成月度行动计划 → 用户每月更新 → AI 复盘。

---

## 2. 第一版 MVP 目标

### 2.1 核心目标

第一版的核心不是功能完整，而是验证用户是否认为以下体验有价值：

> 输入自己的财富目标和当前财务数据后，系统能清楚告诉用户：
> 你现在离目标还有多远，按当前路径多久能达成，当前最大瓶颈是什么，下个月应该做什么。

### 2.2 MVP 成功标准

第一版 MVP 成功，需要验证以下行为：

1. 用户愿意输入财富目标。
2. 用户愿意填写基础财务数据。
3. 用户愿意查看目标测算结果。
4. 用户认为 AI 总结有帮助。
5. 用户愿意保存目标。
6. 用户愿意每月回来更新一次数据。
7. 用户愿意查看月度 AI 复盘。
8. 用户愿意根据建议调整储蓄、支出或收入行为。

---

## 3. 产品形态

### 3.1 推荐形态

第一版采用：

> **移动端优先的 Web App + PWA 能力**

不建议第一版做 Mac 桌面版，也不建议一开始做原生 App。

### 3.2 原因

Web App 更适合 MVP 验证：

1. 用户可以直接通过链接体验。
2. 无需下载安装。
3. 适合做目标测算和报告分享。
4. 适合快速迭代页面和 AI Prompt。
5. 方便后续接入登录、订阅、数据分析。
6. 可以兼容手机和桌面端。
7. 后续可以通过 PWA 提供类似 App 的入口。

### 3.3 用户体验原则

第一版应遵循：

> 先给用户结果，再要求用户登录。

推荐流程：

```text
用户打开网页
↓
输入财富目标和基础数据
↓
立即生成目标测算结果
↓
AI 给出简短诊断
↓
引导用户登录保存目标
↓
登录后进入目标仪表盘
```

---

## 4. 技术架构

### 4.1 总体架构

```text
Web App 前端
  ↓
Next.js App Router
  ↓
Supabase Auth / Postgres / RLS
  ↓
AI Gateway
  ↓
OpenAI / 其他 LLM Provider
```

### 4.2 技术栈建议

| 模块    | 技术                                  |
| ----- | ----------------------------------- |
| 前端框架  | Next.js                             |
| UI    | Tailwind CSS + shadcn/ui            |
| 数据库   | Supabase Postgres                   |
| 用户认证  | Supabase Auth                       |
| 权限隔离  | Supabase Row Level Security         |
| AI 调用 | Next.js API Routes / Server Actions |
| 部署    | Vercel                              |
| 本地缓存  | LocalStorage                        |
| 类型校验  | Zod                                 |
| 表单    | React Hook Form                     |
| 图表    | Recharts                            |
| 状态管理  | React Query / TanStack Query        |

### 4.3 架构原则

Supabase 不作为理财产品的业务模块，而作为通用产品底座。

整体分层：

```text
core 通用底座
├── auth 用户认证
├── profile 用户资料
├── supabase client
├── database repository
├── ai gateway
├── analytics 事件
└── storage 预留

features/wealth 理财业务
├── goals 财富目标
├── snapshots 财务快照
├── reports AI 报告
├── journals 成功日记
├── tasks 行动任务
└── calculators 测算引擎
```

### 4.4 代码目录建议

```text
src/
├── app/
│   ├── page.tsx
│   ├── wealth/
│   │   ├── page.tsx
│   │   ├── goals/
│   │   ├── dashboard/
│   │   ├── snapshots/
│   │   ├── reports/
│   │   └── journals/
│   └── api/
│       ├── ai/
│       │   ├── initial-analysis/
│       │   ├── monthly-report/
│       │   └── journal-summary/
│       └── webhooks/
│
├── core/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── server.ts
│   │   └── middleware.ts
│   ├── auth/
│   ├── profile/
│   ├── ai/
│   │   ├── ai-gateway.ts
│   │   ├── prompts.ts
│   │   └── schemas.ts
│   ├── analytics/
│   └── db/
│
├── features/
│   └── wealth/
│       ├── components/
│       ├── repositories/
│       ├── services/
│       ├── calculators/
│       ├── prompts/
│       ├── schemas/
│       └── types/
│
├── shared/
│   ├── components/
│   ├── utils/
│   └── constants/
│
└── styles/
```

---

## 5. 数据存储策略

### 5.1 总体策略

第一版采用：

> **Supabase 做正式数据存储，LocalStorage 做未登录试用和表单草稿。**

### 5.2 LocalStorage 存储内容

未登录状态下，仅本地保存轻量数据：

| 数据       | 说明         |
| -------- | ---------- |
| 目标测算表单草稿 | 防止刷新丢失     |
| 临时测算结果   | 未登录用户查看报告  |
| 最近一次输入数据 | 方便用户返回继续填写 |
| UI 状态    | 是否看过引导、主题等 |

本地数据可以丢失，不作为正式数据源。

### 5.3 Supabase 存储内容

登录后保存正式数据：

| 数据      | 说明             |
| ------- | -------------- |
| 用户资料    | 用户基础信息         |
| 财富目标    | 用户创建的财富目标      |
| 月度财务快照  | 每月资产、负债、收入、支出  |
| AI 报告   | 首次分析、月度复盘、阶段诊断 |
| 成功日记    | 用户记录的正向财务行为    |
| 行动任务    | 系统生成的月度行动计划    |
| 事件数据    | 产品使用行为埋点       |
| AI 调用日志 | 模型、成本、状态、错误信息  |

---

## 6. 数据库设计

### 6.1 通用表：profiles

用户资料表。

```sql
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  avatar_url text,
  locale text default 'zh-CN',
  timezone text default 'Asia/Shanghai',
  onboarding_completed boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### 6.2 通用表：events

产品事件表，用于 MVP 行为分析。

```sql
create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  anonymous_id text,
  app_key text not null,
  event_name text not null,
  properties jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);
```

理财产品事件示例：

```text
wealth_calculator_started
wealth_calculation_completed
wealth_goal_saved
wealth_snapshot_created
wealth_ai_report_generated
wealth_journal_created
wealth_task_completed
```

### 6.3 通用表：ai_requests

AI 调用日志表。

```sql
create table public.ai_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  app_key text not null,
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
```

### 6.4 业务表：wealth_goals

财富目标表。

```sql
create table public.wealth_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount numeric not null,
  target_date date not null,
  initial_net_worth numeric default 0,
  monthly_contribution numeric default 0,
  expected_annual_return numeric default 0.06,
  risk_level text default 'balanced',
  motivation text,
  status text default 'active',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

字段说明：

| 字段                     | 说明                                   |
| ---------------------- | ------------------------------------ |
| target_amount          | 目标金额，例如 10000000                     |
| target_date            | 目标达成日期                               |
| initial_net_worth      | 创建目标时的净资产                            |
| monthly_contribution   | 当前每月可投入金额                            |
| expected_annual_return | 预期年化收益率                              |
| risk_level             | conservative / balanced / aggressive |
| motivation             | 目标意义                                 |
| status                 | active / archived / completed        |

### 6.5 业务表：wealth_financial_snapshots

月度财务快照表。

```sql
create table public.wealth_financial_snapshots (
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
```

说明：

* 每个目标每个月最多一条快照。
* 这是做趋势分析和 AI 复盘的核心表。
* `net_worth` 可以由 `total_assets - total_liabilities` 计算，也可以冗余存储，方便查询。

### 6.6 业务表：wealth_ai_reports

AI 报告表。

```sql
create table public.wealth_ai_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.wealth_goals(id) on delete cascade,
  snapshot_id uuid references public.wealth_financial_snapshots(id) on delete set null,
  report_type text not null,
  title text not null,
  summary text not null,
  diagnosis text,
  suggestions jsonb default '[]'::jsonb,
  action_items jsonb default '[]'::jsonb,
  risk_notes text,
  model_name text,
  created_at timestamptz default now()
);
```

`report_type` 可选：

```text
initial_analysis
monthly_review
quarterly_review
journal_summary
```

### 6.7 业务表：wealth_success_journals

成功日记表。

```sql
create table public.wealth_success_journals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.wealth_goals(id) on delete cascade,
  entry_date date not null,
  category text not null,
  content text not null,
  ai_reflection text,
  created_at timestamptz default now()
);
```

`category` 可选：

```text
income_growth
saving
investment_discipline
learning
confidence
```

### 6.8 业务表：wealth_action_tasks

月度行动任务表。

```sql
create table public.wealth_action_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.wealth_goals(id) on delete cascade,
  month date not null,
  task_type text not null,
  title text not null,
  description text,
  target_value numeric,
  current_value numeric default 0,
  is_completed boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

`task_type` 可选：

```text
saving
expense_control
income_growth
investment_discipline
learning
review
```

---

## 7. RLS 权限策略

所有包含 `user_id` 的业务表必须开启 RLS。

### 7.1 通用策略

```sql
alter table public.wealth_goals enable row level security;
alter table public.wealth_financial_snapshots enable row level security;
alter table public.wealth_ai_reports enable row level security;
alter table public.wealth_success_journals enable row level security;
alter table public.wealth_action_tasks enable row level security;
```

以 `wealth_goals` 为例：

```sql
create policy "Users can select own wealth goals"
on public.wealth_goals
for select
using (auth.uid() = user_id);

create policy "Users can insert own wealth goals"
on public.wealth_goals
for insert
with check (auth.uid() = user_id);

create policy "Users can update own wealth goals"
on public.wealth_goals
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own wealth goals"
on public.wealth_goals
for delete
using (auth.uid() = user_id);
```

其他业务表同理。

### 7.2 AI 请求权限

`ai_requests` 可以允许用户读取自己的记录，也可以第一版只允许服务端写入，前端不展示。

推荐第一版：

* 用户不可直接插入；
* 服务端通过 service role 写入；
* 用户可以不查询。

---

## 8. 核心计算逻辑

### 8.1 目标完成率

```text
目标完成率 = 当前净资产 / 目标金额
```

### 8.2 剩余缺口

```text
剩余缺口 = 目标金额 - 当前净资产
```

### 8.3 月储蓄率

```text
月储蓄率 = 月结余 / 月收入
```

### 8.4 负债率

```text
负债率 = 总负债 / 总资产
```

### 8.5 应急金覆盖月数

```text
应急金覆盖月数 = 应急金 / 月支出
```

### 8.6 未来资产估算

按月复利计算：

```text
未来资产 =
当前净资产 × (1 + 月收益率)^月数
+
每月投入 × [((1 + 月收益率)^月数 - 1) / 月收益率]
```

其中：

```text
月收益率 = (1 + 年化收益率)^(1/12) - 1
```

### 8.7 反推每月所需投入

```text
每月所需投入 =
[目标金额 - 当前净资产 × (1 + 月收益率)^月数]
/
[((1 + 月收益率)^月数 - 1) / 月收益率]
```

如果月收益率为 0，则：

```text
每月所需投入 = (目标金额 - 当前净资产) / 月数
```

### 8.8 当前路径预计达成时间

通过循环或二分法计算：

```text
从第 1 个月开始模拟资产增长
直到未来资产 >= 目标金额
输出所需月数
```

第一版可以限制最大模拟 600 个月，即 50 年。

---

## 9. 页面设计

### 9.1 Landing / 目标测算页

这是未登录用户的核心入口。

#### 用户输入

| 字段      | 类型                        |
| ------- | ------------------------- |
| 目标金额    | number                    |
| 目标年限    | number                    |
| 当前净资产   | number                    |
| 每月可投入金额 | number                    |
| 预期年化收益率 | select，3% / 6% / 8% / 自定义 |
| 风险偏好    | select，稳健 / 平衡 / 进取       |

#### 页面输出

1. 当前目标完成率；
2. 目标剩余缺口；
3. 按当前路径预计达成时间；
4. 若按期达成，每月需要投入多少钱；
5. 当前每月投入缺口；
6. AI 简版诊断；
7. 保存目标按钮。

#### 核心交互

```text
用户输入数据
↓
点击“生成我的财富目标报告”
↓
系统计算结果
↓
AI 生成简版总结
↓
展示报告
↓
引导登录保存
```

### 9.2 登录 / 注册页

支持：

1. 邮箱登录；
2. Google 登录；
3. 后续可加 Apple 登录。

MVP 可以先支持邮箱 magic link 或 Google 登录。

### 9.3 目标仪表盘页

登录后首页。

#### 展示内容

| 模块    | 内容                 |
| ----- | ------------------ |
| 目标卡片  | 目标金额、当前净资产、完成率     |
| 进度条   | 当前完成百分比            |
| 关键数字  | 剩余缺口、预计达成时间、每月所需投入 |
| 本月状态  | 本月已投入、本月缺口         |
| AI 提醒 | 当前最大瓶颈和建议          |
| 快捷入口  | 更新财务数据、生成复盘、写成功日记  |

### 9.4 财务快照更新页

每月更新一次。

#### 输入字段

| 字段   | 说明              |
| ---- | --------------- |
| 总资产  | 现金、存款、投资、房产等汇总  |
| 总负债  | 房贷、车贷、信用卡、消费贷   |
| 月收入  | 工资、奖金、副业        |
| 月支出  | 所有支出            |
| 本月投入 | 转入长期资产或目标账户的钱   |
| 应急金  | 可用于应急的现金类资金     |
| 投资资产 | 基金、股票、ETF 等长期资产 |
| 备注   | 本月特殊情况          |

#### 输出

保存后展示：

1. 净资产；
2. 月结余；
3. 储蓄率；
4. 负债率；
5. 目标进度变化；
6. 是否偏离计划。

### 9.5 AI 复盘页

#### 展示内容

1. 本月总结；
2. 净资产变化；
3. 收入支出变化；
4. 储蓄率变化；
5. 目标进度变化；
6. 当前最大问题；
7. 下月建议；
8. 行动任务列表；
9. 风险提醒。

### 9.6 成功日记页

#### 输入字段

| 字段 | 说明                       |
| -- | ------------------------ |
| 日期 | 默认今天                     |
| 类型 | 赚钱 / 省钱 / 投资纪律 / 学习 / 信心 |
| 内容 | 用户记录一件正向行为               |

#### 输出

1. 成功日记列表；
2. 连续记录天数；
3. 本周记录数量；
4. AI 周总结，后续版本可做。

### 9.7 设置页

第一版需要包含：

1. 用户资料；
2. 默认币种；
3. 数据导出；
4. 删除目标；
5. 删除全部数据；
6. 免责声明；
7. 隐私说明。

---

## 10. AI 功能设计

### 10.1 AI 第一版职责

AI 不做具体投资推荐，只做：

1. 总结；
2. 诊断；
3. 行动建议；
4. 鼓励；
5. 风险提醒。

### 10.2 AI 不做的事情

明确禁止：

1. 不推荐具体股票；
2. 不推荐具体基金；
3. 不承诺收益；
4. 不提供个性化证券投资建议；
5. 不指导用户加杠杆；
6. 不鼓励高风险投机；
7. 不输出“稳赚”“保本”等表述。

### 10.3 首次目标分析 Prompt 输入

传给 AI 的数据需要脱敏，不传姓名、邮箱、手机号。

示例结构：

```json
{
  "goal_name": "赚到1000万",
  "target_amount": 10000000,
  "target_years": 15,
  "current_net_worth": 1000000,
  "monthly_contribution": 20000,
  "expected_annual_return": 0.06,
  "required_monthly_contribution": 27200,
  "monthly_gap": 7200,
  "projected_amount_at_target_date": 6720000,
  "target_gap_at_target_date": 3280000,
  "risk_level": "balanced"
}
```

### 10.4 首次目标分析输出格式

AI 需要输出结构化 JSON，方便前端展示和落库。

```json
{
  "title": "你的1000万目标分析",
  "summary": "你当前目标完成率为10%，如果按照当前每月投入和预期收益率，15年后预计资产约为672万元。",
  "diagnosis": "当前最大瓶颈是每月可投入现金流不足，而不是投资收益率。",
  "suggestions": [
    "优先把每月投入从2万元提升到2.72万元。",
    "未来12个月重点提升收入或降低非必要支出。",
    "不要为了追赶目标盲目提高投资风险。"
  ],
  "action_items": [
    {
      "type": "saving",
      "title": "本月固定投入2万元到目标账户"
    },
    {
      "type": "income_growth",
      "title": "本月寻找1个增加收入的机会"
    },
    {
      "type": "review",
      "title": "月底更新一次净资产"
    }
  ],
  "risk_notes": "以上测算基于假设收益率，不代表实际收益，也不构成投资建议。"
}
```

### 10.5 月度复盘 Prompt 输入

```json
{
  "goal": {
    "target_amount": 10000000,
    "target_date": "2041-12-31",
    "expected_annual_return": 0.06
  },
  "current_snapshot": {
    "month": "2026-06-01",
    "net_worth": 1030000,
    "monthly_income": 60000,
    "monthly_expense": 35000,
    "monthly_surplus": 25000,
    "monthly_contribution": 20000
  },
  "previous_snapshot": {
    "month": "2026-05-01",
    "net_worth": 1000000,
    "monthly_income": 60000,
    "monthly_expense": 37000,
    "monthly_surplus": 23000,
    "monthly_contribution": 20000
  },
  "calculated_metrics": {
    "net_worth_change": 30000,
    "savings_rate": 0.4167,
    "target_progress": 0.103,
    "monthly_required_contribution": 27200,
    "monthly_gap": 7200
  }
}
```

### 10.6 月度复盘输出格式

```json
{
  "title": "2026年6月财富复盘",
  "summary": "本月你的净资产增加3万元，主要来自工资结余和持续投入。",
  "diagnosis": "你的储蓄率有所改善，但距离目标所需月投入仍有7200元缺口。",
  "suggestions": [
    "保持每月2万元的固定投入。",
    "优先尝试将月结余提升到2.72万元。",
    "下个月重点关注非必要支出和收入增长。"
  ],
  "action_items": [
    {
      "type": "saving",
      "title": "下月继续投入2万元以上"
    },
    {
      "type": "expense_control",
      "title": "将非必要支出减少2000元"
    },
    {
      "type": "income_growth",
      "title": "尝试新增一个副业或加薪机会"
    }
  ],
  "risk_notes": "不要为了弥补现金流缺口而盲目提高投资风险。"
}
```

---

## 11. 核心功能优先级

### 11.1 P0 必须做

P0 是第一版上线必须具备的功能。

| 功能      | 说明                   |
| ------- | -------------------- |
| 目标测算页   | 用户输入目标和当前数据          |
| 测算引擎    | 计算目标完成率、所需月投入、预计达成时间 |
| AI 首次分析 | 生成目标诊断和建议            |
| 登录      | 用户保存目标               |
| 保存财富目标  | 写入 wealth_goals      |
| 目标仪表盘   | 展示目标进度               |
| 月度财务快照  | 用户每月更新数据             |
| AI 月度复盘 | 生成月度总结               |
| RLS 权限  | 用户只能访问自己的数据          |
| 基础免责声明  | 不构成投资建议              |

### 11.2 P1 第二阶段做

| 功能     | 说明             |
| ------ | -------------- |
| 成功日记   | 用户记录正向财务行为     |
| 行动任务   | AI 生成任务，用户勾选完成 |
| 事件埋点   | 分析用户行为         |
| 报告分享   | 生成可分享报告        |
| PWA    | 添加到手机桌面        |
| 数据导出   | 导出 CSV / JSON  |
| 删除账户数据 | 提升信任           |

### 11.3 P2 后续再做

| 功能        | 说明          |
| --------- | ----------- |
| 多目标管理     | 买房、退休、教育金等  |
| 家庭账户      | 夫妻 / 家庭共同规划 |
| 预算系统      | 更细粒度支出管理    |
| 图表增强      | 趋势、预测、情景分析  |
| 年度财富报告    | 高级付费功能      |
| 订阅支付      | Pro 会员      |
| 小程序 / App | 增强触达        |
| Mac 桌面版   | 深度用户使用      |

---

## 12. MVP 用户流程

### 12.1 未登录用户流程

```text
访问 Landing Page
↓
输入目标金额、目标年限、当前净资产、每月投入、收益率
↓
点击生成报告
↓
系统完成测算
↓
AI 生成简版总结
↓
用户查看财富目标报告
↓
点击保存目标
↓
引导登录
↓
登录后写入 Supabase
↓
进入目标仪表盘
```

### 12.2 登录用户流程

```text
登录
↓
进入目标仪表盘
↓
查看当前目标进度
↓
月底更新财务快照
↓
系统重新计算目标进度
↓
AI 生成月度复盘
↓
系统生成下月行动任务
↓
用户执行任务
↓
下个月继续更新
```

---

## 13. 产品文案原则

### 13.1 语气

产品文案应该：

1. 清晰；
2. 克制；
3. 有鼓励感；
4. 不夸大收益；
5. 不制造焦虑；
6. 不承诺结果。

### 13.2 示例文案

好的文案：

```text
你当前离目标还有 900 万。
按照当前每月投入 2 万、年化 6% 测算，预计 19 年左右达成。
如果希望 15 年内达成，你需要把每月投入提升到约 2.72 万。
```

不好的文案：

```text
只要坚持投资，你一定能赚到 1000 万。
```

### 13.3 免责声明

页面底部和 AI 报告中需要展示：

```text
本产品仅用于财富目标规划、财务测算和行为复盘，不构成投资建议、理财建议或任何金融产品推荐。测算结果基于用户输入和假设收益率，实际结果可能存在差异。
```

---

## 14. 隐私与安全原则

### 14.1 第一版不采集的数据

第一版不采集：

1. 银行卡号；
2. 证券账户；
3. 交易流水；
4. 身份证号；
5. 精确工资流水；
6. 具体持仓明细；
7. 通讯录。

### 14.2 第一版只采集汇总数据

只需要用户输入：

1. 总资产；
2. 总负债；
3. 月收入；
4. 月支出；
5. 月投入；
6. 应急金；
7. 投资资产总额。

### 14.3 AI 数据最小化

调用 AI 时只传财务汇总数据，不传身份信息。

不传：

1. email；
2. 姓名；
3. 手机号；
4. 账号 ID；
5. 任何可识别身份的字段。

### 14.4 用户数据控制

第一版应提供：

1. 删除目标；
2. 删除财务快照；
3. 删除成功日记；
4. 删除 AI 报告；
5. 后续支持导出全部数据；
6. 后续支持注销账号。

---

## 15. 开发任务拆解

### 15.1 阶段一：项目初始化

任务：

1. 创建 Next.js 项目。
2. 配置 Tailwind CSS。
3. 配置 shadcn/ui。
4. 配置 Supabase。
5. 配置环境变量。
6. 配置 Supabase Auth。
7. 创建数据库 migration。
8. 创建 RLS policy。
9. 创建基础 layout。
10. 创建通用 UI 组件。

验收标准：

1. 项目可以本地启动。
2. 用户可以登录。
3. 登录后可以读取当前用户。
4. Supabase 连接正常。
5. 数据库表创建完成。
6. RLS 生效。

### 15.2 阶段二：目标测算功能

任务：

1. 创建目标测算表单。
2. 实现计算函数。
3. 展示测算结果。
4. 保存未登录草稿到 LocalStorage。
5. 实现保存目标到 Supabase。
6. 登录后进入仪表盘。

验收标准：

1. 用户可以输入目标数据。
2. 系统可以输出目标完成率。
3. 系统可以输出每月所需投入。
4. 系统可以输出预计达成时间。
5. 用户登录后可以保存目标。
6. 用户刷新后目标仍存在。

### 15.3 阶段三：AI 首次分析

任务：

1. 创建 AI Gateway。
2. 创建首次目标分析 Prompt。
3. 定义 JSON 输出 Schema。
4. 调用 AI 生成目标分析。
5. 保存 AI 报告到 wealth_ai_reports。
6. 前端展示 AI 总结、诊断、建议和行动任务。

验收标准：

1. AI 输出结构稳定。
2. AI 不输出具体投资产品推荐。
3. AI 报告可以落库。
4. 用户可以在仪表盘查看首次分析。
5. AI 调用失败时有 fallback 文案。

### 15.4 阶段四：目标仪表盘

任务：

1. 读取用户目标。
2. 展示目标进度。
3. 展示关键指标。
4. 展示 AI 提醒。
5. 增加更新财务数据入口。
6. 增加生成月度复盘入口。

验收标准：

1. 用户可以看到自己的目标。
2. 用户可以看到当前完成率。
3. 用户可以看到剩余缺口。
4. 用户可以看到当前预计达成时间。
5. 用户可以进入财务快照页面。

### 15.5 阶段五：月度财务快照

任务：

1. 创建快照表单。
2. 保存月度快照。
3. 计算净资产、储蓄率、负债率。
4. 与上月快照对比。
5. 展示历史快照列表。

验收标准：

1. 用户可以保存每月财务数据。
2. 同一个目标同一个月份只能有一条快照。
3. 用户可以修改当月快照。
4. 仪表盘可以读取最新快照。
5. 系统可以计算与上月的变化。

### 15.6 阶段六：AI 月度复盘

任务：

1. 读取当前快照和上月快照。
2. 计算变化指标。
3. 构造月度复盘 Prompt。
4. 调用 AI 生成月度报告。
5. 保存到 wealth_ai_reports。
6. 生成行动任务并保存。
7. 前端展示月度复盘。

验收标准：

1. AI 可以总结本月表现。
2. AI 可以指出最大瓶颈。
3. AI 可以给出下月建议。
4. AI 可以生成 3 个行动任务。
5. AI 报告可以重复查看，不重复调用。
6. AI 报告中包含风险提醒。

### 15.7 阶段七：成功日记

任务：

1. 创建成功日记表单。
2. 支持选择记录类型。
3. 保存成功日记。
4. 展示日记列表。
5. 后续生成周总结。

验收标准：

1. 用户可以创建成功日记。
2. 用户可以按时间查看记录。
3. 用户可以删除记录。
4. 日记可以关联到财富目标。

---

## 16. 第一版验收清单

### 16.1 产品验收

* [ ] 用户可以完成一次未登录目标测算。
* [ ] 用户可以看到清晰的目标报告。
* [ ] 用户可以登录并保存目标。
* [ ] 用户可以查看目标仪表盘。
* [ ] 用户可以每月更新财务数据。
* [ ] 用户可以生成 AI 月度复盘。
* [ ] 用户可以查看行动建议。
* [ ] 用户可以看到免责声明。

### 16.2 技术验收

* [ ] Supabase Auth 正常。
* [ ] 所有业务表 RLS 开启。
* [ ] 用户无法读取其他用户数据。
* [ ] AI 调用走服务端，不暴露 API Key。
* [ ] AI 输出有 JSON Schema 校验。
* [ ] AI 调用失败有 fallback。
* [ ] 核心计算函数有单元测试。
* [ ] 页面在移动端可正常使用。

### 16.3 数据验收

* [ ] wealth_goals 可以正常增删改查。
* [ ] wealth_financial_snapshots 可以正常增删改查。
* [ ] wealth_ai_reports 可以保存和读取。
* [ ] wealth_success_journals 可以保存和读取。
* [ ] wealth_action_tasks 可以保存和读取。
* [ ] events 可以记录关键事件。
* [ ] ai_requests 可以记录 AI 调用。

---

## 17. 开发顺序建议

推荐按以下顺序开发：

```text
1. 项目初始化
2. Supabase Auth
3. 数据库表和 RLS
4. 目标测算计算器
5. 未登录目标报告页
6. 保存目标
7. 目标仪表盘
8. AI 首次目标分析
9. 月度财务快照
10. AI 月度复盘
11. 行动任务
12. 成功日记
13. 事件埋点
14. 数据删除和免责声明
15. PWA 和报告分享
```

第一阶段可以先做到第 10 步，就具备完整 MVP 闭环。

---

## 18. 第一版核心范围

### 18.1 必须包含

第一版上线必须有：

1. 目标测算；
2. 登录保存；
3. 目标仪表盘；
4. 月度财务快照；
5. AI 首次分析；
6. AI 月度复盘；
7. 行动建议；
8. 数据权限隔离；
9. 免责声明。

### 18.2 可以暂缓

以下功能可以第二阶段再做：

1. 多目标；
2. 预算细分；
3. 投资组合分析；
4. 具体资产类别管理；
5. 付费订阅；
6. 家庭账户；
7. App；
8. Mac 桌面版；
9. 小程序；
10. 银行账户接入。

---

## 19. 产品风险

### 19.1 用户不愿意填写财务数据

解决方案：

1. 第一版只问汇总数据，不问明细。
2. 先让用户体验测算结果，再要求登录。
3. 强调不采集银行账号和交易流水。
4. 支持手动填写，不强制绑定账户。

### 19.2 用户误以为是投资建议

解决方案：

1. 所有 AI 报告都加风险提醒。
2. 不推荐具体产品。
3. 不承诺收益。
4. 文案使用“测算”“假设”“规划”，避免使用“稳赚”“推荐买入”。

### 19.3 AI 输出不稳定

解决方案：

1. 使用结构化 JSON 输出。
2. 使用 Schema 校验。
3. 输出失败时重试一次。
4. 仍失败时使用本地规则生成 fallback 总结。

### 19.4 用户留存不足

解决方案：

1. 月度提醒。
2. 目标进度变化。
3. AI 月报。
4. 成功日记。
5. 可分享报告。
6. 行动任务完成反馈。

---

## 20. 下一步开发建议

建议下一步直接进入开发准备：

### Step 1：确定技术栈

推荐：

```text
Next.js + Supabase + Tailwind + shadcn/ui + OpenAI API
```

### Step 2：创建项目骨架

包括：

```text
core/supabase
core/auth
core/ai
features/wealth
features/wealth/calculators
features/wealth/repositories
```

### Step 3：先做目标测算页

优先完成：

```text
输入目标数据
↓
本地计算
↓
展示目标报告
```

这一步不依赖 AI，也不依赖登录，是最快能看到产品雏形的部分。

### Step 4：接入 Supabase 保存目标

实现：

```text
登录
↓
保存目标
↓
进入仪表盘
```

### Step 5：接入 AI 分析

实现：

```text
目标测算数据
↓
AI 生成分析
↓
保存报告
↓
展示在仪表盘
```

---

## 21. 一句话总结

本 MVP 的本质不是一个记账工具，也不是一个投资交易工具，而是：

> 一个基于目标测算、财务数据量化和 AI 复盘能力的个人财富目标教练。

第一版应尽量保持简单，只验证一个核心价值：

> 用户输入目标和现状后，是否愿意相信并持续使用这个系统，帮助自己一步步接近财富目标。
