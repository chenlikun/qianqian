"use client";

import * as React from "react";
import { Trash2, Loader2 } from "lucide-react";
import { deleteGoalAction } from "@/features/wealth/actions";
import { Button } from "@/shared/components/ui/button";
import { useToast } from "@/shared/components/ui/toast";

interface Props {
  goalId: string;
  goalName: string;
}

export function DeleteGoalButton({ goalId, goalName }: Props) {
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [confirming, setConfirming] = React.useState(false);

  function handleDelete() {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    startTransition(async () => {
      const fd = new FormData();
      fd.set("goalId", goalId);
      await deleteGoalAction(fd);
    });
  }

  if (!confirming) {
    return (
      <Button variant="danger" onClick={handleDelete}>
        <Trash2 className="h-4 w-4" />
        删除当前目标
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <p className="text-sm text-[var(--color-danger)]">
        确认删除「{goalName}」及其所有数据？
      </p>
      <Button variant="danger" onClick={handleDelete} disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        确认删除
      </Button>
      <Button variant="ghost" onClick={() => setConfirming(false)}>
        取消
      </Button>
    </div>
  );
}
