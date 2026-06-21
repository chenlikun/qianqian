"use client";

import * as React from "react";
import { Trash2, BookHeart } from "lucide-react";
import { deleteJournalAction } from "@/features/wealth/actions";
import { Badge } from "@/shared/components/ui/badge";
import { JOURNAL_CATEGORY_LABEL, type JournalCategory } from "@/shared/constants/wealth";
import { formatDate } from "@/shared/utils/format";
import type { WealthSuccessJournal } from "@/core/supabase/database.types";

interface Props {
  journals: WealthSuccessJournal[];
}

export function JournalList({ journals }: Props) {
  const [pending, startTransition] = React.useTransition();

  function remove(id: string) {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("journalId", id);
      await deleteJournalAction(fd);
    });
  }

  if (journals.length === 0) {
    return (
      <div className="flex h-full min-h-[200px] flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--color-line-strong)] bg-[var(--color-surface)] p-8 text-center">
        <BookHeart className="h-6 w-6 text-[var(--color-ink-faint)]" />
        <p className="mt-3 font-display text-base text-[var(--color-ink-soft)]">
          还没有记录
        </p>
        <p className="mt-1 text-sm text-[var(--color-ink-faint)]">
          从一件小事开始记起，坚持会带来改变。
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-[var(--space-card)] shadow-[var(--shadow-card)]">
      <h2 className="mb-3 font-display text-lg text-[var(--color-ink)]">
        我的日记
      </h2>
      <ul className="space-y-3">
        {journals.map((j) => (
          <li
            key={j.id}
            className="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface-muted)] p-3.5"
          >
            <div className="flex items-center justify-between">
              <Badge variant="accent">
                {JOURNAL_CATEGORY_LABEL[j.category as JournalCategory] ?? j.category}
              </Badge>
              <div className="flex items-center gap-3">
                <span className="text-xs text-[var(--color-ink-faint)]">
                  {formatDate(j.entry_date)}
                </span>
                <button
                  type="button"
                  onClick={() => remove(j.id)}
                  disabled={pending}
                  className="text-[var(--color-ink-faint)] transition-colors hover:text-[var(--color-danger)]"
                  aria-label="删除"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink)]">
              {j.content}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
