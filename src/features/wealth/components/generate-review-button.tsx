"use client";

import * as React from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { generateReviewAction } from "@/features/wealth/actions";
import { Button } from "@/shared/components/ui/button";
import { useToast } from "@/shared/components/ui/toast";

interface Props {
  goalId: string;
  disabled?: boolean;
}

export function GenerateReviewButton({ goalId, disabled }: Props) {
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();

  function handleGenerate() {
    if (disabled) {
      toast("本月已生成过复盘，或暂无快照", "info");
      return;
    }
    startTransition(async () => {
      const fd = new FormData();
      fd.set("goalId", goalId);
      const res = await generateReviewAction(fd);
      if (res?.error) toast(res.error, "error");
    });
  }

  return (
    <Button
      variant="accent"
      onClick={handleGenerate}
      disabled={pending || disabled}
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Sparkles className="h-4 w-4" />
      )}
      {pending ? "生成中…" : "生成月度复盘"}
    </Button>
  );
}
