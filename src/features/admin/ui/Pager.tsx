"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

/** "Page 2 of 5" with previous/next. Hidden when there's only one page. */
export function Pager({
  page,
  totalPages,
  total,
  noun,
  onPage,
}: {
  page: number;
  totalPages: number;
  total: number;
  noun: string;
  onPage: (p: number) => void;
}) {
  if (totalPages <= 1) return null;
  const btn =
    "grid size-9 place-items-center rounded-full bg-white ring-1 ring-line hover:ring-ink/40 disabled:opacity-40";
  return (
    <div className="mt-4 flex items-center justify-between gap-2 text-sm text-ink-soft">
      <span>
        {total.toLocaleString("en-IN")} {noun}
      </span>
      <span className="flex items-center gap-2">
        Page {page} of {totalPages}
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          aria-label="Previous page"
          className={btn}
        >
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
          aria-label="Next page"
          className={btn}
        >
          <ChevronRight size={16} />
        </button>
      </span>
    </div>
  );
}

export function TableSkeleton() {
  return (
    <div className="space-y-2 p-4" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="h-12 animate-pulse rounded-xl bg-mist/70" />
      ))}
    </div>
  );
}
