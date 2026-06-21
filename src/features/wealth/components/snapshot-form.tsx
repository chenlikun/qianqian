"use client";

import * as React from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { saveSnapshotAction } from "@/features/wealth/actions";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Select } from "@/shared/components/ui/select";
import { Textarea } from "@/shared/components/ui/textarea";
import { useToast } from "@/shared/components/ui/toast";
import { deriveSnapshotMetrics, sumLineItems } from "@/features/wealth/calculators/wealth";
import { currentMonth, formatCurrency, formatPercent } from "@/shared/utils/format";
import {
  categoriesForType,
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  type LineItem,
  type LineItemType,
} from "@/shared/constants/wealth";
import type { WealthFinancialSnapshot } from "@/core/supabase/database.types";

const lineItemSchema = z.object({
  type: z.enum(["income", "expense"]),
  category: z.string().min(1),
  label: z.string().min(1),
  amount: z.number().min(0),
});

const schema = z.object({
  totalAssets: z.number().min(0),
  totalLiabilities: z.number().min(0),
  monthlyContribution: z.number().min(0),
  emergencyFund: z.number().min(0).default(0),
  investmentAssets: z.number().min(0).default(0),
  lineItems: z.array(lineItemSchema).default([]),
  notes: z.string().max(500).optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  goalId: string;
  defaultContribution: number;
  defaultAssets: number;
  defaultLiabilities: number;
  latest: WealthFinancialSnapshot | null;
}

export function SnapshotForm({
  goalId,
  defaultContribution,
  defaultAssets,
  defaultLiabilities,
  latest,
}: Props) {
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();

  const defaults: FormValues = latest
    ? {
        totalAssets: latest.total_assets,
        totalLiabilities: latest.total_liabilities,
        monthlyContribution: latest.monthly_contribution,
        emergencyFund: latest.emergency_fund ?? 0,
        investmentAssets: latest.investment_assets ?? 0,
        lineItems: (latest.line_items ?? []) as LineItem[],
        notes: latest.notes ?? "",
      }
    : {
        // 首次填写：资产/负债从目标带入，避免重复填写
        totalAssets: defaultAssets,
        totalLiabilities: defaultLiabilities,
        monthlyContribution: defaultContribution,
        emergencyFund: 0,
        investmentAssets: 0,
        lineItems: [],
        notes: "",
      };

  const { register, handleSubmit, watch, control, setValue } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });

  const { fields, append, remove } = useFieldArray({ control, name: "lineItems" });

  const watchedValues = watch();
  const lineItems = watchedValues.lineItems ?? [];
  const { income: monthlyIncome, expense: monthlyExpense } = sumLineItems(lineItems);

  // 实时预览派生指标（渲染期间计算，无副作用）
  const preview = React.useMemo(
    () =>
      deriveSnapshotMetrics({
        totalAssets: Number(watchedValues.totalAssets) || 0,
        totalLiabilities: Number(watchedValues.totalLiabilities) || 0,
        monthlyIncome,
        monthlyExpense,
        emergencyFund: Number(watchedValues.emergencyFund) || 0,
        monthlyContribution: Number(watchedValues.monthlyContribution) || 0,
      }),
    [watchedValues, monthlyIncome, monthlyExpense],
  );

  const addItem = (type: LineItemType) => {
    const cat = categoriesForType(type)[0];
    append({ type, category: cat.value, label: cat.label, amount: 0 });
  };

  const onSubmit = handleSubmit((data) => {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("goalId", goalId);
      fd.set("snapshotMonth", currentMonth());
      fd.set("totalAssets", String(data.totalAssets));
      fd.set("totalLiabilities", String(data.totalLiabilities));
      fd.set("monthlyContribution", String(data.monthlyContribution));
      fd.set("emergencyFund", String(data.emergencyFund ?? 0));
      fd.set("investmentAssets", String(data.investmentAssets ?? 0));
      fd.set("lineItems", JSON.stringify(data.lineItems ?? []));
      fd.set("notes", data.notes ?? "");
      const res = await saveSnapshotAction(fd);
      if (res?.error) toast(res.error, "error");
    });
  });

  const incomeItems = fields
    .map((f, idx) => ({ field: f, idx }))
    .filter(({ field }) => (field as unknown as LineItem).type === "income");
  const expenseItems = fields
    .map((f, idx) => ({ field: f, idx }))
    .filter(({ field }) => (field as unknown as LineItem).type === "expense");

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]"
    >
      <h2 className="font-display text-lg text-[var(--color-ink)]">
        {latest ? "更新本月财务数据" : "填写首次财务快照"}
      </h2>
      <p className="mt-1 text-xs text-[var(--color-ink-faint)]">
        收支用明细项录入，系统自动汇总。所有金额单位为元。
      </p>

      <div className="mt-5 grid gap-5">
        {/* 资产负债 */}
        <div className="grid grid-cols-2 gap-3">
          <Field label="总资产">
            <Input type="number" min="0" step="any" {...register("totalAssets", { valueAsNumber: true })} />
          </Field>
          <Field label="总负债">
            <Input type="number" min="0" step="any" {...register("totalLiabilities", { valueAsNumber: true })} />
          </Field>
        </div>

        {/* 收入明细 */}
        <LineItemsSection
          title="月收入明细"
          total={monthlyIncome}
          items={incomeItems}
          categories={INCOME_CATEGORIES}
          register={register}
          onAdd={() => addItem("income")}
          onRemove={remove}
          onCategoryChange={(idx, value, label) => {
            // 分类切换时，若 label 还是预设值则同步为新分类的预设标签
            const currentLabel = lineItems[idx]?.label ?? "";
            const isPreset = INCOME_CATEGORIES.some((c) => c.label === currentLabel) || !currentLabel;
            if (isPreset) setValue(`lineItems.${idx}.label`, label);
          }}
        />

        {/* 支出明细 */}
        <LineItemsSection
          title="月支出明细"
          total={monthlyExpense}
          items={expenseItems}
          categories={EXPENSE_CATEGORIES}
          register={register}
          onAdd={() => addItem("expense")}
          onRemove={remove}
          onCategoryChange={(idx, value, label) => {
            const currentLabel = lineItems[idx]?.label ?? "";
            const isPreset = EXPENSE_CATEGORIES.some((c) => c.label === currentLabel) || !currentLabel;
            if (isPreset) setValue(`lineItems.${idx}.label`, label);
          }}
        />

        {/* 投入与其他 */}
        <Field label="本月投入（转入长期资产的钱）">
          <Input type="number" min="0" step="any" {...register("monthlyContribution", { valueAsNumber: true })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="应急金">
            <Input type="number" min="0" step="any" {...register("emergencyFund", { valueAsNumber: true })} />
          </Field>
          <Field label="投资资产">
            <Input type="number" min="0" step="any" {...register("investmentAssets", { valueAsNumber: true })} />
          </Field>
        </div>
        <Field label="备注（可选）">
          <Textarea {...register("notes")} placeholder="本月特殊情况，如奖金、大额支出等" />
        </Field>
      </div>

      {/* 实时预览 */}
      <div className="mt-5 grid grid-cols-2 gap-3 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] p-4 sm:grid-cols-4">
        <Preview label="净资产" value={formatCurrency(preview.netWorth)} />
        <Preview label="月结余" value={formatCurrency(preview.monthlySurplus)} tone={preview.monthlySurplus >= 0 ? "positive" : "danger"} />
        <Preview label="储蓄率" value={formatPercent(preview.savingsRate)} />
        <Preview label="负债率" value={formatPercent(preview.debtRatio)} />
      </div>

      <Button type="submit" size="lg" className="mt-5 w-full" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {pending ? "保存中…" : "保存本月快照"}
      </Button>
      <p className="mt-1 text-xs text-[var(--color-ink-faint)]">
        保存后可在 AI 复盘页生成本月复盘。
      </p>
    </form>
  );
}

/** 收支明细区块：标题 + 合计 + 明细行 + 添加按钮 */
function LineItemsSection({
  title,
  total,
  items,
  categories,
  register,
  onAdd,
  onRemove,
  onCategoryChange,
}: {
  title: string;
  total: number;
  items: { field: Record<string, unknown>; idx: number }[];
  categories: { value: string; label: string }[];
  register: ReturnType<typeof useForm<FormValues>>["register"];
  onAdd: () => void;
  onRemove: (index: number) => void;
  onCategoryChange: (idx: number, value: string, label: string) => void;
}) {
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-line)] p-3.5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-medium text-[var(--color-ink)]">{title}</h3>
        <span className="text-sm tnum text-[var(--color-accent-deep)]">
          合计 {formatCurrency(total)}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="mb-2 text-xs text-[var(--color-ink-faint)]">
          暂无明细，点下方按钮添加。
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map(({ field, idx }) => (
            <li key={field.id as string} className="flex items-center gap-2">
              <Select
                className="h-9 w-auto min-w-[7rem] flex-1 text-xs"
                {...register(`lineItems.${idx}.category`)}
                onChange={(e) => {
                  const cat = categories.find((c) => c.value === e.target.value);
                  if (cat) onCategoryChange(idx, cat.value, cat.label);
                }}
              >
                {categories.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
              <Input
                className="h-9 w-auto min-w-[6rem] flex-1 text-xs"
                placeholder="备注"
                {...register(`lineItems.${idx}.label`)}
              />
              <Input
                type="number"
                min="0"
                step="any"
                className="h-9 w-28 text-xs tnum"
                {...register(`lineItems.${idx}.amount`, { valueAsNumber: true })}
              />
              <button
                type="button"
                onClick={() => onRemove(idx)}
                className="shrink-0 text-[var(--color-ink-faint)] transition-colors hover:text-[var(--color-danger)]"
                aria-label="删除"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-2 -ml-1 text-xs"
        onClick={onAdd}
      >
        <Plus className="h-3.5 w-3.5" />
        添加明细
      </Button>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function Preview({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "positive" | "danger";
}) {
  return (
    <div>
      <p className="text-xs text-[var(--color-ink-faint)]">{label}</p>
      <p
        className={`mt-0.5 text-sm font-medium tnum ${
          tone === "positive"
            ? "text-[var(--color-positive)]"
            : tone === "danger"
              ? "text-[var(--color-danger)]"
              : "text-[var(--color-ink)]"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
