import Link from "next/link";

interface Props {
  title: string;
  desc: string;
  href?: string;
  cta?: string;
}

export function EmptyState({ title, desc, href, cta }: Props) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-line-strong)] bg-[var(--color-surface)] px-6 py-12 text-center">
      <h3 className="font-display text-lg text-[var(--color-ink)]">{title}</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--color-ink-faint)]">
        {desc}
      </p>
      {href && cta && (
        <Link
          href={href}
          className="mt-5 inline-flex h-11 items-center rounded-[var(--radius-md)] bg-[var(--color-accent)] px-6 text-sm font-medium text-white shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--color-accent-deep)]"
        >
          {cta}
        </Link>
      )}
    </div>
  );
}
