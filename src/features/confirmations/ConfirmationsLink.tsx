import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import type { ConfirmationProgress } from "./types";

/** Header button to the booking's service confirmations, with "2/5". */
export function ConfirmationsLink({
  bookingId,
  progress,
}: {
  bookingId: string;
  progress?: ConfirmationProgress;
}) {
  const total = progress?.total ?? 0;
  const done = progress?.confirmed ?? 0;
  const tone =
    total === 0
      ? "text-ink-soft"
      : done === total
        ? "text-emerald-700"
        : progress!.attention > 0
          ? "text-red-600"
          : "text-ink-soft";
  return (
    <Link
      href={`/dashboard/bookings/${bookingId}/confirmations`}
      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:ring-ink/40"
    >
      <ClipboardCheck size={15} aria-hidden="true" /> Confirmations
      {total > 0 && (
        <span className={`tabular-nums ${tone}`}>
          {done}/{total}
        </span>
      )}
    </Link>
  );
}
