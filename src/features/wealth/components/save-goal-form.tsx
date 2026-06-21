"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { saveGoalAction } from "@/features/wealth/actions";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { useToast } from "@/shared/components/ui/toast";
import type { RiskLevel } from "@/shared/constants/wealth";
import { Loader2 } from "lucide-react";

/** 从测算页 sessionStorage 读取的 pending-goal payload */
interface PendingGoal {
  targetAmount: number;
  targetYears: number;
  currentAssets: number;
  currentLiabilities: number;
  currentNetWorth: number;
  monthlyContribution: number;
  expectedAnnualReturn: number;
  riskLevel: RiskLevel;
}

export function SaveGoalForm({ existingName }: { existingName: string | null }) {
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [input, setInput] = React.useState<PendingGoal | null>(null);
  const isUpdate = Boolean(existingName);

  React.useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem("qianqian:pending-goal");
      if (raw) setInput(JSON.parse(raw) as PendingGoal);
    } catch {
      // ignore
    }
  }, []);

  const { register, handleSubmit, formState } = useForm<{ name: string; motivation?: string }>({
    defaultValues: {
      name: existingName ?? "我的财富目标",
      motivation: "",
    },
  });

  const onSubmit = handleSubmit((data) => {
    if (!input) {
      toast("未找到测算数据，请返回重新测算", "error");
      return;
    }
    startTransition(async () => {
      const fd = new FormData();
      fd.set("name", data.name);
      fd.set("targetAmount", String(input.targetAmount));
      fd.set("targetYears", String(input.targetYears));
      fd.set("currentAssets", String(input.currentAssets));
      fd.set("currentLiabilities", String(input.currentLiabilities));
      fd.set("monthlyContribution", String(input.monthlyContribution));
      fd.set("expectedAnnualReturn", String(input.expectedAnnualReturn));
      fd.set("riskLevel", input.riskLevel);
      fd.set("motivation", data.motivation ?? "");
      const res = await saveGoalAction(fd);
      if (res?.error) toast(res.error, "error");
    });
  });

  if (!input) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-line-strong)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-faint)]">
        未找到测算数据。
        <a href="/#calculator" className="ml-1 text-[var(--color-accent-deep)] underline">
          返回测算
        </a>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)]"
    >
      <div className="space-y-4">
        <div className="grid gap-1.5">
          <Label htmlFor="name">{isUpdate ? "目标名称" : "为目标命名"}</Label>
          <Input id="name" {...register("name", { required: true })} />
          {isUpdate && (
            <p className="text-xs text-[var(--color-ink-faint)]">
              这是你的现有目标，可改名或保留原名。
            </p>
          )}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="motivation">这个目标对你的意义（可选）</Label>
          <Textarea
            id="motivation"
            placeholder="例如：给家人更好的生活，或 40 岁前实现财务自由"
            {...register("motivation")}
          />
        </div>
      </div>

      <div className="mt-5 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] p-4 text-xs leading-relaxed text-[var(--color-ink-soft)]">
        {isUpdate ? "将更新：" : "将保存："}目标 {input.targetAmount.toLocaleString()} 元 / {input.targetYears} 年，
        当前总资产 {input.currentAssets.toLocaleString()} 元 / 总负债{" "}
        {input.currentLiabilities.toLocaleString()} 元（净资产{" "}
        {input.currentNetWorth.toLocaleString()} 元），每月投入{" "}
        {input.monthlyContribution.toLocaleString()} 元，年化{" "}
        {(input.expectedAnnualReturn * 100).toFixed(1)}%。
      </div>

      <Button
        type="submit"
        size="lg"
        className="mt-5 w-full"
        disabled={pending || !formState.isValid && !formState.isSubmitted}
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {pending
          ? isUpdate ? "正在更新目标…" : "正在保存并生成分析…"
          : isUpdate ? "更新目标" : "保存目标并生成分析"}
      </Button>
    </form>
  );
}
