"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { type CalculatorInput } from "@/features/wealth/schemas/calculator";
import { calculateWealth } from "@/features/wealth/calculators/wealth";
import { CalculatorResultCard } from "./calculator-result";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Select } from "@/shared/components/ui/select";
import {
  RETURN_PRESETS,
  RISK_LEVEL_LABEL,
  riskLevelFromReturn,
} from "@/shared/constants/wealth";
import { useToast } from "@/shared/components/ui/toast";
import { useLocalStorageState } from "@/shared/hooks/use-local-storage";
import { isSupabaseConfiguredClient } from "@/core/supabase/client-config";
import { formatCurrency } from "@/shared/utils/format";

const DRAFT_KEY = "qianqian:calculator-draft";

/** 测算页表单值：净资产拆成资产/负债采集，净资产派生。
 *  风险偏好不再让用户手选，由收益率派生（riskLevelFromReturn），保证两者自洽。 */
const calculatorFormSchema = z.object({
  targetAmount: z.number().positive("目标金额必须大于 0"),
  targetYears: z.number().int().min(1).max(50, "目标年限需在 1-50 年之间"),
  currentAssets: z.number().min(0, "总资产不能为负"),
  currentLiabilities: z.number().min(0, "总负债不能为负"),
  monthlyContribution: z.number().min(0, "每月投入不能为负"),
  expectedAnnualReturn: z.number().min(0).max(0.25, "年化收益率需在 0-25% 之间"),
});

type CalculatorFormValues = z.infer<typeof calculatorFormSchema>;

const DEFAULT_VALUES: CalculatorFormValues = {
  targetAmount: 1_000_0000,
  targetYears: 15,
  currentAssets: 100_0000,
  currentLiabilities: 0,
  monthlyContribution: 2_0000,
  expectedAnnualReturn: 0.06,
};

/** 兼容旧 draft（只有 currentNetWorth）转成新表单值，强制数字字段为合法 number */
function normalizeDraft(raw: unknown): CalculatorFormValues {
  if (!raw || typeof raw !== "object") return DEFAULT_VALUES;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown, fallback: number) =>
    Number.isFinite(Number(v)) ? Number(v) : fallback;

  if (r.currentAssets !== undefined) {
    // 新格式：逐字段强制数字，避免脏值导致提交校验失败
    return {
      targetAmount: num(r.targetAmount, DEFAULT_VALUES.targetAmount),
      targetYears: num(r.targetYears, DEFAULT_VALUES.targetYears),
      currentAssets: num(r.currentAssets, 0),
      currentLiabilities: num(r.currentLiabilities, 0),
      monthlyContribution: num(
        r.monthlyContribution,
        DEFAULT_VALUES.monthlyContribution,
      ),
      expectedAnnualReturn: num(
        r.expectedAnnualReturn,
        DEFAULT_VALUES.expectedAnnualReturn,
      ),
    };
  }
  // 旧格式：currentNetWorth → currentAssets, liabilities=0
  return {
    targetAmount: num(r.targetAmount, DEFAULT_VALUES.targetAmount),
    targetYears: num(r.targetYears, DEFAULT_VALUES.targetYears),
    currentAssets: num(r.currentNetWorth, 0),
    currentLiabilities: 0,
    monthlyContribution: num(
      r.monthlyContribution,
      DEFAULT_VALUES.monthlyContribution,
    ),
    expectedAnnualReturn: num(
      r.expectedAnnualReturn,
      DEFAULT_VALUES.expectedAnnualReturn,
    ),
  };
}

/** 表单值 → 引擎输入（净资产派生、风险偏好由收益率派生） */
function toCalculatorInput(v: CalculatorFormValues): CalculatorInput {
  return {
    targetAmount: v.targetAmount,
    targetYears: v.targetYears,
    currentNetWorth: v.currentAssets - v.currentLiabilities,
    monthlyContribution: v.monthlyContribution,
    expectedAnnualReturn: v.expectedAnnualReturn,
    riskLevel: riskLevelFromReturn(v.expectedAnnualReturn),
  };
}

export function CalculatorForm() {
  const { toast } = useToast();
  const [result, setResult] = React.useState<ReturnType<
    typeof calculateWealth
  > | null>(null);
  const [isCalculating, setIsCalculating] = React.useState(false);
  const [rawDraft, setRawDraft] = useLocalStorageState<unknown>(DRAFT_KEY, null);

  const draft = React.useMemo(
    () => normalizeDraft(rawDraft),
    [rawDraft],
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CalculatorFormValues>({
    resolver: zodResolver(calculatorFormSchema),
    defaultValues: draft,
  });

  // localStorage hydration 后，draft 可能从 DEFAULT_VALUES 变成存储的旧值。
  // useForm 的 defaultValues 只在挂载时读一次，需用 reset 同步，否则表单内部值
  // 与显示不一致（导致默认值 1000 万 提交时报「必须大于 0」）。
  const hydratedRef = React.useRef(false);
  React.useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    reset(draft);
  }, [draft, reset]);

  const watchedReturn = watch("expectedAnnualReturn");
  const watchedAssets = watch("currentAssets");
  const watchedLiabilities = watch("currentLiabilities");
  const netWorth = (Number(watchedAssets) || 0) - (Number(watchedLiabilities) || 0);

  const onSubmit = (data: CalculatorFormValues) => {
    // 埋点：开始测算（fire-and-forget，不阻塞 UI）
    fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventName: "wealth_calculator_started" }),
    }).catch(() => {});
    setIsCalculating(true);
    window.setTimeout(() => {
      const input = toCalculatorInput(data);
      const r = calculateWealth(input);
      setResult(r);
      setRawDraft(data);
      setIsCalculating(false);
      // 埋点：测算完成
      fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventName: "wealth_calculation_completed",
          properties: { can_reach: r.canReachAtTargetDate },
        }),
      }).catch(() => {});
      toast("已生成测算结果", "success");
    }, 250);
  };

  const handleSave = () => {
    if (!result) return;
    if (!isSupabaseConfiguredClient()) {
      toast("尚未配置登录服务，请稍后再试", "error");
      return;
    }
    // payload 含资产/负债 + 派生净资产 + 派生风险偏好，save-goal 页据此保存目标
    const baseDraft = draft ?? DEFAULT_VALUES;
    const payload = {
      ...baseDraft,
      currentNetWorth: baseDraft.currentAssets - baseDraft.currentLiabilities,
      riskLevel: riskLevelFromReturn(baseDraft.expectedAnnualReturn),
    };
    window.sessionStorage.setItem(
      "qianqian:pending-goal",
      JSON.stringify(payload),
    );
    window.location.href = "/wealth/save-goal";
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
      {/* 输入区 */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]"
      >
        <div className="mb-5">
          <h2 className="font-display text-xl text-[var(--color-ink)]">
            填写你的财富目标
          </h2>
          <p className="mt-1 text-sm text-[var(--color-ink-faint)]">
            只需汇总数据，无需任何账户明细。数据仅存本地浏览器。
          </p>
        </div>

        <div className="grid gap-4">
          <Field label="目标金额（元）" error={errors.targetAmount?.message}>
            <Input
              type="number"
              step="any"
              min="1"
              {...register("targetAmount", { valueAsNumber: true })}
            />
          </Field>

          <Field label="目标年限（年）" error={errors.targetYears?.message}>
            <Input
              type="number"
              min="1"
              max="50"
              {...register("targetYears", { valueAsNumber: true })}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="当前总资产（元）" error={errors.currentAssets?.message}>
              <Input
                type="number"
                step="any"
                min="0"
                {...register("currentAssets", { valueAsNumber: true })}
              />
            </Field>
            <Field label="当前总负债（元）" error={errors.currentLiabilities?.message}>
              <Input
                type="number"
                step="any"
                min="0"
                {...register("currentLiabilities", { valueAsNumber: true })}
              />
            </Field>
          </div>
          <p className="-mt-2 text-xs text-[var(--color-ink-faint)] tnum">
            净资产 = 总资产 − 总负债 = <span className="text-[var(--color-ink-soft)]">{formatCurrency(netWorth)}</span>
          </p>

          <Field
            label="每月可投入（元）"
            error={errors.monthlyContribution?.message}
          >
            <Input
              type="number"
              step="any"
              min="0"
              {...register("monthlyContribution", { valueAsNumber: true })}
            />
          </Field>

          <Field label="预期年化收益率">
            <Select
              value={watchedReturn}
              onChange={(e) =>
                setValue("expectedAnnualReturn", Number(e.target.value), {
                  shouldValidate: true,
                })
              }
            >
              {RETURN_PRESETS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </Select>
            <p className="text-xs text-[var(--color-ink-faint)]">
              风险偏好将根据收益率自动判定为
              <span className="ml-1 font-medium text-[var(--color-accent-deep)]">
                {RISK_LEVEL_LABEL[riskLevelFromReturn(Number(watchedReturn) || 0.06)]}
              </span>
              ，避免收益假设与风险承受力不一致。
            </p>
          </Field>
        </div>

        <Button type="submit" size="lg" className="mt-6 w-full" disabled={isCalculating}>
          {isCalculating ? "测算中…" : "生成我的财富目标报告"}
        </Button>
      </form>

      {/* 结果区 */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        {result ? (
          <CalculatorResultCard
            result={result}
            input={toCalculatorInput(draft ?? DEFAULT_VALUES)}
            onSave={handleSave}
          />
        ) : (
          <EmptyResult />
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      {children}
      {error && (
        <p className="text-xs text-[var(--color-danger)]">{error}</p>
      )}
    </div>
  );
}

function EmptyResult() {
  return (
    <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--color-line-strong)] bg-[var(--color-surface)] p-8 text-center">
      <p className="font-display text-lg text-[var(--color-ink-soft)]">
        填写左侧数据，立即看到你的目标距离
      </p>
      <p className="mt-2 max-w-xs text-sm text-[var(--color-ink-faint)]">
        包括目标完成率、剩余缺口、按当前路径预计达成时间，以及每月还需投入多少。
      </p>
    </div>
  );
}
