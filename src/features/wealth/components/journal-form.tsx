"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { createJournalAction } from "@/features/wealth/actions";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { Select } from "@/shared/components/ui/select";
import { useToast } from "@/shared/components/ui/toast";
import { Loader2 } from "lucide-react";
import { JOURNAL_CATEGORY_LABEL, type JournalCategory } from "@/shared/constants/wealth";

interface Props {
  goalId: string;
  defaultDate: string;
}

export function JournalForm({ goalId, defaultDate }: Props) {
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      entryDate: defaultDate,
      category: "saving" as JournalCategory,
      content: "",
    },
  });

  const onSubmit = handleSubmit((data) => {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("goalId", goalId);
      fd.set("entryDate", data.entryDate);
      fd.set("category", data.category);
      fd.set("content", data.content);
      const res = await createJournalAction(fd);
      if (res?.error) {
        toast(res.error, "error");
      } else {
        toast("已记录这条成功日记", "success");
        reset({ ...data, content: "" });
      }
    });
  });

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]"
    >
      <h2 className="font-display text-lg text-[var(--color-ink)]">
        记一件正向行为
      </h2>
      <div className="mt-4 grid gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="entryDate">日期</Label>
            <Input id="entryDate" type="date" {...register("entryDate")} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="category">类型</Label>
            <Select id="category" {...register("category")}>
              {(Object.keys(JOURNAL_CATEGORY_LABEL) as JournalCategory[]).map(
                (k) => (
                  <option key={k} value={k}>
                    {JOURNAL_CATEGORY_LABEL[k]}
                  </option>
                ),
              )}
            </Select>
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="content">内容</Label>
          <Textarea
            id="content"
            {...register("content", { required: true })}
            placeholder="例如：今天忍住没买不必要的物品，省下 300 元。"
          />
        </div>
      </div>
      <Button type="submit" size="lg" className="mt-4 w-full" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {pending ? "保存中…" : "保存记录"}
      </Button>
    </form>
  );
}
