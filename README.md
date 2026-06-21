# 钱钱 · AI 财富目标教练

把模糊的财富目标（「赚到 1000 万」「财务自由」）变成可测算、可追踪、可执行的月度计划。

> 核心闭环：创建财富目标 → 填写当前财务情况 → 系统测算差距 → AI 诊断 → 生成月度行动 → 每月更新 → AI 复盘

## 技术栈

- **Next.js 16** (App Router, Turbopack) + React 19 + TypeScript
- **Tailwind CSS v4** + 手写 shadcn 风格组件
- **Supabase** (Auth / Postgres / RLS)
- **DeepSeek** AI（未配置 Key 时自动走本地规则 fallback）
- **Zod** 校验 / **React Hook Form** 表单 / **Recharts** 图表 / **TanStack Query**
- **Vitest** 单元测试

## 快速开始

```bash
pnpm install
cp .env.local.example .env.local   # 填入凭证
pnpm dev
```

未配置任何凭证时，测算页仍可完整使用（纯前端 + 本地 fallback），登录与持久化功能待凭证就绪后启用。

## 环境变量

| 变量 | 说明 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 项目 URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase Publishable key（公开，可暴露到前端） |
| `SUPABASE_SECRET_KEY` | Supabase Secret key（机密，仅服务端，绕过 RLS 写 AI 日志） |
| `DEEPSEEK_API_KEY` | DeepSeek API Key（不配则走本地 fallback） |
| `DEEPSEEK_BASE_URL` | 默认 `https://api.deepseek.com` |
| `DEEPSEEK_MODEL` | 默认 `deepseek-chat` |

> Supabase 新版后台把 key 改名了：**Publishable key** = 原 anon key，**Secret key** = 原 service_role key。在 项目 → Settings → API 获取。

## 数据库初始化

在 Supabase 项目 **SQL Editor** 中执行 [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql)。

该脚本会创建全部表、触发器（注册用户自动建 profile、updated_at 维护）和 RLS 策略（用户只能访问自己的数据）。

## 登录配置

支持邮箱 magic link 与 Google OAuth 两种登录方式。

### 1. Supabase 回调白名单（两种登录都需要）

Supabase → Authentication → URL Configuration：
- **Site URL** 设为生产域名（本地开发可暂设 `http://localhost:3000`）
- **Redirect URLs** 加入：
  - `http://localhost:3000/auth/callback`（本地）
  - `https://<生产域名>/auth/callback`（上线后）

### 2. 邮箱登录

Supabase → Authentication → Providers → **Email**，保持启用即可（magic link 默认开启）。

### 3. Google 登录

**a. Google Cloud Console 创建 OAuth 凭证**

1. https://console.cloud.google.com/ → 选/建项目
2. APIs & Services → **OAuth consent screen**：User Type 选 External，填 App name「钱钱」、support email，Scopes 加 `email` 和 `profile`，测试用户加自己的 Gmail，保存（Testing 状态即可用）
3. APIs & Services → **Credentials** → Create Credentials → OAuth client ID：
   - Application type: Web application
   - Authorized JavaScript origins: `http://localhost:3000`（及生产域名）
   - Authorized redirect URIs: `https://<你的项目ref>.supabase.co/auth/v1/callback`（**注意是 Supabase 的回调地址，不是应用地址**）
   - 创建后复制 **Client ID** 和 **Client Secret**

**b. Supabase 后台填入凭证**

Supabase → Authentication → Providers → **Google**：开启 Enable，粘贴上一步的 Client ID / Client Secret，保存。

完成后点登录页「使用 Google 登录」即可跳转 Google 选账号并回跳进仪表盘。

## 常用命令

```bash
pnpm dev          # 本地开发
pnpm build        # 生产构建
pnpm typecheck    # 类型检查
pnpm test         # 单元测试
```

## 目录结构

```
src/
├── app/                      # 路由（首页测算 / 登录 / 财富区各页）
├── core/
│   ├── ai/                   # AI Gateway、schemas、Prompt
│   ├── auth/                 # 会话与守卫
│   └── supabase/             # client / server / proxy
├── features/
│   ├── auth/                 # 登录表单、登出
│   └── wealth/
│       ├── actions.ts        # Server Actions
│       ├── calculators/      # 测算引擎（含单测）
│       ├── components/       # 测算表单、仪表盘卡片、报告视图等
│       ├── prompts/          # AI Prompt（脱敏、合规）
│       ├── repositories/     # 数据访问层
│       ├── services/         # AI 服务、dashboard 聚合、fallback
│       └── schemas/          # Zod schema
├── proxy.ts                  # Next 16 proxy（会话刷新 + 路由守卫）
└── shared/                   # UI 组件、工具、常量
```

## 测算公式

严格按产品文档第 8 节实现，月复利：

```
月收益率 = (1 + 年化)^(1/12) - 1
未来资产 = 当前净资产 × (1+r)^n + 每月投入 × [((1+r)^n - 1) / r]
所需每月投入 = [目标 - 当前净资产 × (1+r)^n] / [((1+r)^n - 1) / r]
```

`r = 0` 时退化为线性累加。预计达成时间逐月模拟，上限 600 个月（50 年）。

## 合规与隐私

- AI 只做总结、诊断、建议、鼓励、风险提醒，**不推荐具体产品、不承诺收益**。
- 调用 AI 时只传脱敏的财务汇总数据，不传邮箱、姓名等身份信息。
- Prompt 和 fallback 文案均含风险提醒与免责声明。
- 仅存储汇总财务数据，不采集银行卡号、证券账户、交易流水、身份证号。

## 免责声明

本产品仅用于财富目标规划、财务测算和行为复盘，不构成投资建议、理财建议或任何金融产品推荐。测算结果基于用户输入和假设收益率，实际结果可能存在差异。
