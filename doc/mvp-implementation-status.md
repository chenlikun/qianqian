# 钱钱 MVP 实现状态盘点

盘点日期：2026-06-20

本文档以当前代码为准，记录 MVP 已经实现的功能、部分实现的能力、尚未实现的事项，以及下一阶段产品改进优先级。原始产品方案见 [qianqian.md](./qianqian.md)，产品体验迭代讨论见 [product-experience-iteration.md](./product-experience-iteration.md)。

## 1. 当前结论

当前项目已经具备第一个 MVP 的核心闭环：

```text
未登录目标测算
-> 登录保存目标
-> 仪表盘查看目标进度
-> 每月填写财务快照
-> 生成 AI 首次分析 / 月度复盘
-> 生成行动任务
-> 记录成功日记
```

主要短板不在于登录或基础链路缺失，而在于产品价值仍偏向“财富计算器 + AI 总结”。下一阶段应重点提升：

- 用户每月回来更新的理由；
- 任务的可执行性和可验收性；
- 复盘对行为改变的指导力度；
- MVP 成功标准所需的数据埋点；
- 用户对数据安全和可控性的信任。

## 2. 已实现功能

### 2.1 登录与路由守卫

已实现：

- 邮箱 magic link 登录。
- Google OAuth 登录。
- `/auth/callback` 换码并按 `redirect` 回跳。
- 登录错误提示。
- Supabase 未配置时的降级提示。
- `/wealth/*` 路由登录守卫。
- 已登录用户访问 `/auth/*` 时跳转到 `/wealth/dashboard`。
- 未登录访问受保护页面时跳转 `/auth/login?redirect=...`。
- 全站 header 自感知登录态：`SiteHeader` 为 async server component，已登录显示用户名 + 「我的仪表盘」入口，未登录显示「登录」；各页面无需手动传 prop。

主要代码入口：

- `src/features/auth/components/auth-form.tsx`
- `src/app/auth/login/page.tsx`
- `src/app/auth/callback/route.ts`
- `src/core/auth/session.ts`
- `src/core/supabase/middleware.ts`
- `src/proxy.ts`

### 2.2 未登录目标测算

已实现：

- Landing page + 财富目标测算表单。
- LocalStorage 保存测算草稿。
- 目标金额、目标年限、当前总资产、当前总负债、每月投入、预期年化收益率、风险偏好输入。
- 净资产由「总资产 − 总负债」实时派生展示。
- 目标完成率、剩余缺口、到期预计资产、预计达成时间、所需月投入、月投入缺口展示。
- **情景对比**：测算结果展示 4 条调整路径（每月多投入 / 延长目标期限 / 降低预期收益率 / 降低目标金额），每条含「能否按期达成 + 预计达成时间 + 到期资产 + 到期缺口 + 克制说明」，把「我做不到」变成「我可以选择」，降低首次测算后的焦虑流失。
- 保存目标按钮，未登录时进入登录保存流程。

注：测算页原为「当前净资产」单一输入，后在 0002 migration 中改为资产/负债拆分采集，与快照页口径一致，避免用户重复填写。

主要代码入口：

- `src/app/page.tsx`
- `src/features/wealth/components/calculator-form.tsx`
- `src/features/wealth/components/calculator-result.tsx`
- `src/features/wealth/calculators/wealth.ts`

### 2.3 保存目标与仪表盘

已实现：

- 测算结果通过 sessionStorage 传给 `/wealth/save-goal`。
- 登录后可命名目标并填写目标意义。
- 保存目标到 `wealth_goals`。
- MVP 单目标策略：已有活跃目标时更新目标，否则新建目标。
- save-goal 页区分新建/更新：已有目标时显示「更新你的财富目标」+ 覆盖提示 + 默认原名，按钮改「更新目标」。
- **首次分析只在新建目标时生成一次**，更新目标不重复生成报告和任务（避免堆积）。
- 月度复盘生成任务前先清除当月旧任务，保证每月只有一份任务集。
- 保存目标后进入 dashboard。
- Dashboard 展示目标卡片、进度条、关键指标、本月状态、快捷入口、行动任务和 AI 目标分析。
- 新目标尚无快照时，净资产回退到 `goal.initial_net_worth`，仍能展示完整测算与 KPI，而非全空。

主要代码入口：

- `src/app/wealth/save-goal/page.tsx`
- `src/features/wealth/components/save-goal-form.tsx`
- `src/app/wealth/dashboard/page.tsx`
- `src/features/wealth/services/dashboard.ts`
- `src/features/wealth/actions.ts`

### 2.4 数据库与权限

已实现 migration：

- `profiles`
- `events`
- `ai_requests`
- `wealth_goals`
- `wealth_financial_snapshots`
- `wealth_ai_reports`
- `wealth_success_journals`
- `wealth_action_tasks`

增量 migration：

- `0001_init.sql`：全部表、索引、触发器、RLS。
- `0002_goal_split_and_snapshot_line_items.sql`：
  - `wealth_goals` 增加 `initial_total_assets`、`initial_total_liabilities`（可空，旧目标自动回填）。
  - `wealth_financial_snapshots` 增加 `line_items jsonb`（收支明细数组，默认 `[]`）。
  - 无需新触发器/RLS/索引（明细跟随快照行原子写入）。

已实现：

- 主要索引。
- 注册用户自动创建 profile。
- `updated_at` 触发器。
- 所有用户数据表开启 RLS。
- 业务表按 `user_id` 做 select / insert / update / delete 隔离。
- `ai_requests` 默认不开放普通用户访问，由服务端 service role 写入。

数据库类型（`database.types.ts`）与 migration 对齐：

- `WealthGoal` 含 `initial_net_worth`、`initial_total_assets`、`initial_total_liabilities`。
- `WealthFinancialSnapshot` 含 `line_items: LineItem[]`，`LineItem = { type, category, label, amount }`。

主要代码入口：

- `supabase/migrations/0001_init.sql`
- `supabase/migrations/0002_goal_split_and_snapshot_line_items.sql`
- `src/core/supabase/database.types.ts`
- `src/features/wealth/repositories/wealth-repository.ts`

### 2.5 月度财务快照

已实现：

- 快照表单。
- 总资产、总负债、本月投入、应急金、投资资产、备注输入。
- 月收入、月支出改为**收支明细项录入**：用 `useFieldArray` 添加多行明细，每行含分类下拉（预设分类：工资/理财/炒股/房租/餐饮等）、自定义备注、金额、删除。
- 系统用 `sumLineItems` 由明细实时汇总月收入/月支出，并展示合计。
- 实时预览净资产、月结余、储蓄率、负债率。
- 首次填写时总资产/总负债从目标（`goal.initial_total_assets/liabilities`）预填，避免重复填写。
- 同一目标同一月份 upsert，重复提交会覆盖当月快照；明细从上一条快照 `line_items` 回填。
- 明细以 `line_items` jsonb 落库，汇总值 `monthly_income`/`monthly_expense` 同时落库供趋势分析与 AI 使用。
- 展示净资产趋势图和历史记录。

注：快照页原为月收入/月支出单一汇总输入，后改为明细项录入，降低用户心算负担并记录不同收支来源。

主要代码入口：

- `src/app/wealth/snapshots/page.tsx`
- `src/features/wealth/components/snapshot-form.tsx`
- `src/features/wealth/components/snapshot-history.tsx`
- `src/features/wealth/calculators/wealth.ts`

### 2.6 AI 分析与月度复盘

已实现：

- DeepSeek Chat Completions 调用。
- JSON 输出要求。
- Zod schema 校验。
- 首次目标分析 prompt。
- 月度复盘 prompt。
- AI 失败或未配置时使用本地 fallback。
- 报告落库到 `wealth_ai_reports`。
- AI 请求日志写入 `ai_requests`。
- 根据 AI `action_items` 生成行动任务。

主要代码入口：

- `src/core/ai/ai-gateway.ts`
- `src/core/ai/schemas.ts`
- `src/features/wealth/prompts/prompts.ts`
- `src/features/wealth/services/ai-service.ts`
- `src/features/wealth/services/fallback.ts`
- `src/app/wealth/reports/page.tsx`
- `src/features/wealth/components/report-view.tsx`

### 2.7 财富状态诊断与本月最关键动作

已实现：

- 规则诊断层 `diagnoseWealthState`：基于 goal + 快照 + 派生指标判断瓶颈类型（数据不足 / 应急金不足 / 负债偏高 / 现金流不足 / 目标不可达 / 健康 / 接近目标），按优先级取最严重项。
- 诊断输出本月唯一优先动作：动作标题、为什么是它、建议目标值/当前值、完成后影响说明。
- Dashboard 首屏「本月最关键动作」卡片 + 状态标签（正常推进 / 轻微偏离 / 明显偏离 / 数据不足 / 已接近目标）。
- Dashboard「本月变化」模块：对比上月快照展示净资产 / 储蓄率 / 支出变化。
- 月度复盘 prompt 注入诊断结果，AI 围绕诊断表达；fallback 同样围绕诊断展开。
- 成功日记接入月度复盘：读取当月日记，AI 肯定用户做对的行为。

主要代码入口：

- `src/features/wealth/calculators/diagnosis.ts`
- `src/features/wealth/calculators/diagnosis.test.ts`
- `src/features/wealth/components/priority-action-card.tsx`
- `src/features/wealth/services/dashboard.ts`
- `src/app/wealth/dashboard/page.tsx`
- `src/features/wealth/prompts/prompts.ts`
- `src/features/wealth/services/fallback.ts`

### 2.8 行动任务

已实现：

- 任务列表页。
- Dashboard 任务卡片。
- 任务完成 / 取消完成切换。
- 首次分析和月度复盘后生成任务。

主要代码入口：

- `src/app/wealth/tasks/page.tsx`
- `src/features/wealth/components/task-list.tsx`
- `src/features/wealth/actions.ts`

### 2.9 成功日记

已实现：

- 创建成功日记。
- 删除成功日记。
- 日记列表。
- 连续记录天数。
- 总记录数。
- 本周记录数。

主要代码入口：

- `src/app/wealth/journals/page.tsx`
- `src/features/wealth/components/journal-form.tsx`
- `src/features/wealth/components/journal-list.tsx`
- `src/features/wealth/actions.ts`

### 2.10 设置、隐私与免责声明

已实现：

- 账户邮箱展示。
- 默认币种展示。
- 退出登录。
- 删除当前目标，并级联删除目标下关联数据。
- 隐私说明。
- 免责声明。

主要代码入口：

- `src/app/wealth/settings/page.tsx`
- `src/features/auth/components/sign-out-button.tsx`
- `src/features/wealth/components/delete-goal-button.tsx`
- `src/shared/constants/wealth.ts`

### 2.11 关于页与隐私说明

已实现：

- `/about` 页面：产品定位介绍（目标测算 / AI 复盘 / 合规克制）。
- 隐私说明（`#privacy` 锚点）：不采集明细、仅存汇总数据、AI 数据脱敏、RLS 隔离、可删除。
- 免责声明。

主要代码入口：

- `src/app/about/page.tsx`

### 2.12 测试

已实现：

- 月化收益率计算测试。
- 未来资产估算测试。
- 所需月投入反推测试。
- 预计达成时间测试。
- 主测算函数测试。
- 快照派生指标测试。
- 快照差异测试。
- 收支明细汇总（`sumLineItems`）测试：按 type 汇总、空数组、NaN amount 安全降级。
- 财富状态诊断（`diagnoseWealthState`）测试：6 种瓶颈类型 + 优先级 + 优先动作字段完整性。
- 情景对比（`generateScenarioPaths`）测试：4 条路径 + 顺序 + 自洽 + 边界（已达标/不可达/年限49/月投0）+ 纯函数性。
- fallback 报告结构集成测试（含诊断注入）。

共 4 个测试文件、50 个测试用例。

主要代码入口：

- `src/features/wealth/calculators/wealth.test.ts`
- `src/features/wealth/calculators/diagnosis.test.ts`
- `src/features/wealth/calculators/scenarios.test.ts`
- `src/features/wealth/calculators/integration.test.ts`

## 3. 部分实现功能

### 3.1 产品事件埋点（已完成）

8 个关键事件全部接入 events 表（service role 写入，失败静默，不存财务金额）：

- `wealth_calculator_started` / `wealth_calculation_completed`（前端 fetch `/api/events`）
- `wealth_goal_saved` / `wealth_snapshot_created` / `wealth_task_completed` / `wealth_journal_created`（server actions）
- `wealth_ai_report_generated`（ai-service 2 处：首次分析 + 月度复盘）
- `wealth_monthly_returned`（dashboard，已有快照+报告时访问仪表盘）

新建 `/wealth/stats` 统计页：展示今日/本周/本月漏斗（含转化率）+ 最近 15 条事件。统计页不加入 WealthNav，直接访问 URL。

主要代码入口：

- `src/core/analytics/events.ts`（logEvent + 事件枚举）
- `src/app/api/events/route.ts`（前端埋点 API）
- `src/app/wealth/stats/page.tsx`（统计页）

### 3.2 行动任务可执行性

`wealth_action_tasks` 表已有 `description`、`target_value`、`current_value` 字段。**已部分解决**：月度复盘生成任务时，诊断的优先动作会转为可验收任务（带 `target_value`/`current_value`/`description` 含影响说明），任务列表展示当前值→目标值进度条。

仍存缺口：

- 任务进度（`current_value`）目前不会随快照更新自动推进，需用户手动感知完成。
- 任务缺少截止周期。
- 同月同类任务可能重复生成（已做按标题去重，但未按 task_type 去重）。

### 3.3 AI 诊断深度

AI 分析和 fallback 已经可用。**已解决**：新增规则诊断层（`diagnoseWealthState`），按优先级判断瓶颈类型（数据不足 / 应急金不足 / 负债偏高 / 现金流不足 / 目标不可达 / 健康 / 接近目标），输出本月唯一优先动作 + 原因 + 影响说明。AI 月度复盘 prompt 注入诊断结果，AI 只负责表达不负责凭空判断；fallback 同样围绕诊断展开。Dashboard 首屏展示「本月最关键动作」卡片 + 状态标签（正常/偏离/数据不足/接近目标）。

仍存缺口：

- 首次目标分析（`generateInitialAnalysis`）尚未接入诊断（首次通常无快照，诊断为数据不足，意义有限）。
- 诊断阈值（储蓄率 20%、应急金 3 个月、负债率 50%）为固定常量，未支持用户自定义。

### 3.4 月度复盘反馈

月度复盘已实现。**已部分解决**：

- Dashboard 新增「本月变化」模块，对比上月快照展示净资产 / 储蓄率 / 支出变化（↑↓ + 颜色）。
- 月度复盘 prompt 强化「变好/变差/下月重点」结构，summary 先点明变化方向。
- 成功日记接入月度复盘：读取当月日记，AI 在 summary/suggestions 中肯定用户做对的行为。

仍存缺口：

- 没有把上月任务完成情况纳入复盘（任务完成仅勾选，未量化影响）。
- 预计达成时间「提前/推迟」未在 UI 显式对比（仅算出月数，未对比上月）。

### 3.5 数据控制能力

设置页已有删除目标，但用户数据控制还不完整。

缺口：

- 不能导出全部数据。
- 不能删除单条快照。
- 不能删除单条 AI 报告。
- 不能删除全部数据但保留账号。
- 不能注销账号。

## 4. 尚未实现功能

以下能力当前未在代码中看到完整实现：

- PWA manifest / service worker / 添加到桌面。
- 月度提醒或通知机制。
- 匿名报告分享。
- 报告图片导出。
- 多目标管理。
- 家庭账户。
- 预算细分。
- 年度财富报告。
- 订阅支付。
- 小程序 / 原生 App / Mac 桌面版。

这些能力大多属于 P1 / P2，未实现不影响当前 MVP 核心闭环成立。

## 5. 当前产品主要问题

### 5.1 产品像“测算工具”，还不像“教练”

当前体验能回答：

- 离目标还差多少；
- 按当前路径多久能达成；
- 每月需要多投入多少。

但还不能很好回答：

- 我这个月最应该改变什么；
- 为什么这件事比其他事更重要；
- 做完这件事后目标会近多少；
- 如果我这个月没做到，下个月如何调整。

### 5.2 用户复访动机不够强

产品要求用户每月回来更新快照，但当前缺少提醒、连续记录、月度变化亮点、任务反馈和明确的下月重点。

### 5.3 行为改变闭环不完整

任务可以勾选，但缺少“任务 -> 数据变化 -> 复盘反馈 -> 新任务”的闭环解释。

### 5.4 信任能力还需增强

产品已声明不采集明细、不构成投资建议，但用户还缺少导出、细粒度删除、AI 数据使用说明等可控能力。

### 5.5 MVP 验证数据不足

没有行为埋点时，无法判断：

- 用户是否愿意输入财富目标；
- 用户是否愿意保存目标；
- 用户是否回来更新快照；
- 用户是否查看 AI 复盘；
- 用户是否完成行动任务。

## 6. 下一阶段优先级

### P0：补齐验证能力（已完成）

8 个关键事件已全部接入 events 表 + `/wealth/stats` 统计页（含今日/本周/本月漏斗与转化率）。详见 3.1 节。

目的：让 MVP 成功标准可衡量。

### P0：打通任务反馈闭环

当前任务已经可验收，但还没有完整形成：

```text
任务目标
-> 本月快照验证
-> 指标变化
-> 复盘反馈
-> 下月任务调整
```

下一步应：

- 复盘时读取上月任务完成情况。
- 用本月快照验证任务是否真的达成。
- 在复盘中说明任务完成或未完成对净资产、储蓄率、支出、投入缺口的影响。
- 未完成任务时，给出更现实的下月调整方案。

目的：让用户感知“行动改变了轨迹”，提高任务完成和次月回访。

### P1：增加情景对比测算（已完成）

已在测算结果展示 4 条调整路径（每月多投入 / 延长目标期限 / 降低预期收益率 / 降低目标金额），纯函数 `generateScenarioPaths` 生成，复用 `calculateWealth`，配 11 个单测。详见 2.2 节。

目的：降低大目标带来的焦虑，让用户看到可选择的调整路径，提高保存目标率。

### P1：增强数据控制

补齐：

- 数据导出；
- 删除单条快照；
- 删除单条报告；
- 删除全部财富数据；
- AI 数据使用说明。

目的：降低用户输入财务数据的心理阻力。

### P2：增长与留存能力

后续再做：

- PWA；
- 月度提醒；
- 匿名报告分享；
- 报告图片导出；
- 多目标管理。

更多产品体验路线见 [product-experience-iteration.md](./product-experience-iteration.md) 第 10 节。

## 7. 原始文档勘误

`doc/qianqian.md` 中部分 checklist 是原始开发计划，不代表当前仍未完成。按当前代码判断：

- 登录不是待开发项，已经实现。
- Supabase migration 和 RLS 不是待开发项，已经实现。
- AI 首次分析和月度复盘不是待开发项，已经实现基础版。
- 成功日记和行动任务不是纯后续功能，已经实现基础版。
- 事件埋点虽然有数据库表，但代码接入仍未完成。

后续讨论产品问题时，应优先引用本文档的实现状态，再对照原始 PRD 做范围判断。
