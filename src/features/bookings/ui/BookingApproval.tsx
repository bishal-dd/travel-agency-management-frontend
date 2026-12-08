"use client";

import { useState } from "react";
import {
  BadgeCheck,
  Clock,
  Loader2,
  RotateCcw,
  Send,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { inputCls } from "../../shared/components/FormBits";
import {
  useAssignBooking,
  useBookingTeam,
  useMyMembership,
  useRequestApproval,
  useRespondToApproval,
  useWithdrawApproval,
} from "../hooks/useBookingApproval";
import type {
  ApprovalEntry,
  ApprovalStatus,
  BookingDetail,
} from "../types/booking";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";

export const ROLE_NAME: Record<string, string> = {
  owner: "Owner",
  admin: "Manager",
  staff: "Staff",
  member: "Staff",
};

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

/** Approval only matters before the booking is confirmed. */
const inApprovalStage = (b: BookingDetail) =>
  b.status === "inquiry" || b.status === "quoted";

/**
 * Why a staff member can't send the quote / confirm yet, or null.
 * Owners and managers never need approval.
 */
export function useApprovalBlock(booking: BookingDetail) {
  const { role, isApprover } = useMyMembership();
  if (!role || isApprover || !booking.approval) return null;
  if (booking.approval.approved) return null;
  return booking.approval.current?.status === "pending"
    ? "Waiting for approval from an owner or manager."
    : "An owner or manager has to approve this booking first. Send it for approval below.";
}

// ---------- Handled by ----------

/** "Handled by" in the booking header: a picker for owners and managers, text for everyone else. */
export function HandledBy({ booking }: { booking: BookingDetail }) {
  const { isApprover } = useMyMembership();
  const { team } = useBookingTeam(isApprover);
  const assign = useAssignBooking();
  const name = booking.assignee?.name;

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="inline-flex items-center gap-1.5 text-ink-soft">
        <UserRound size={14} aria-hidden="true" /> Handled by
      </span>
      {isApprover ? (
        <Select
          value={booking.assignedTo ?? ""}
          disabled={assign.isPending}
          onValueChange={(value) =>
            assign.mutate({
              bookingId: booking.id,
              userId: value || null,
            })
          }
        >
          <SelectTrigger
            aria-label="Handled by"
            className="h-8 w-auto rounded-full bg-white px-3 font-semibold"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Nobody yet</SelectItem>
            {/* Keep the current person listed even if they've left the team. */}
            {booking.assignee &&
              !team.some((m) => m.id === booking.assignee!.id) && (
                <SelectItem value={booking.assignee.id}>
                  {booking.assignee.name}
                </SelectItem>
              )}
            {team.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.name} · {ROLE_NAME[m.role] ?? m.role}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <span className="font-semibold text-ink">{name ?? "Nobody yet"}</span>
      )}
      {assign.isPending && (
        <Loader2 size={14} className="animate-spin text-ink-soft" />
      )}
      {assign.error && (
        <span role="alert" className="text-red-600">
          {assign.error.message}
        </span>
      )}
    </div>
  );
}

// ---------- Approval panel ----------

const STATUS_LOOK: Record<
  ApprovalStatus,
  { label: string; cls: string; icon: typeof Clock }
> = {
  pending: {
    label: "Waiting for approval",
    cls: "bg-marigold/20 text-ink",
    icon: Clock,
  },
  approved: {
    label: "Approved",
    cls: "bg-lagoon-tint text-lagoon-deep",
    icon: BadgeCheck,
  },
  returned: {
    label: "Sent back",
    cls: "bg-red-50 text-red-700",
    icon: RotateCcw,
  },
  withdrawn: {
    label: "Withdrawn",
    cls: "bg-mist text-ink-soft",
    icon: RotateCcw,
  },
  outdated: {
    label: "Changed after approval",
    cls: "bg-marigold/20 text-ink",
    icon: RotateCcw,
  },
};

function StatusPill({ status }: { status: ApprovalStatus }) {
  const look = STATUS_LOOK[status];
  const Icon = look.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${look.cls}`}
    >
      <Icon size={12} aria-hidden="true" /> {look.label}
    </span>
  );
}

/** One line of the story: who asked whom, and what they said. */
function EntryStory({ entry }: { entry: ApprovalEntry }) {
  const asker = entry.requestedBy?.name ?? "Someone";
  const approver = entry.approver?.name ?? "a former team member";
  return (
    <div className="space-y-2 text-sm">
      <p className="text-ink-soft">
        <span className="font-semibold text-ink">{asker}</span> asked{" "}
        <span className="font-semibold text-ink">{approver}</span> ·{" "}
        {when(entry.createdAt)}
      </p>
      {entry.note && (
        <p className="whitespace-pre-wrap rounded-lg bg-mist px-3 py-2 text-ink">
          {entry.note}
        </p>
      )}
      {entry.respondedAt &&
        (entry.status === "approved" ||
          entry.status === "returned" ||
          entry.status === "outdated") && (
          <p className="text-ink-soft">
            {entry.status === "returned" ? "Sent back" : "Approved"} by{" "}
            <span className="font-semibold text-ink">{approver}</span> ·{" "}
            {when(entry.respondedAt)}
          </p>
        )}
      {entry.responseNote && (
        <p
          className={`whitespace-pre-wrap rounded-lg px-3 py-2 ${
            entry.status === "returned"
              ? "bg-red-50 text-red-800"
              : "bg-lagoon-tint text-ink"
          }`}
        >
          {entry.responseNote}
        </p>
      )}
    </div>
  );
}

/** Staff pick an owner or manager and send the booking to them. */
function RequestForm({
  booking,
  disabled,
  again,
}: {
  booking: BookingDetail;
  disabled: boolean;
  again: boolean;
}) {
  const { userId } = useMyMembership();
  const { team, isPending } = useBookingTeam();
  const approvers = team.filter((m) => m.canApprove && m.id !== userId);
  const [approverId, setApproverId] = useState("");
  const [note, setNote] = useState("");
  const request = useRequestApproval();
  const chosen = approverId || approvers[0]?.id || "";

  return (
    <form
      className="mt-3 space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!chosen) return;
        request.mutate(
          { bookingId: booking.id, approverId: chosen, note },
          { onSuccess: () => setNote("") },
        );
      }}
    >
      <label className="block text-xs font-semibold text-ink-soft">
        Approver
        <Select
          value={chosen}
          onValueChange={(value) => setApproverId(value)}
          disabled={isPending || !approvers.length}
        >
          <SelectTrigger className="mt-1">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {approvers.length === 0 && (
              <SelectItem value="">
                {isPending ? "Loading…" : "No owner or manager to ask"}
              </SelectItem>
            )}
            {approvers.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.name} · {ROLE_NAME[m.role] ?? m.role}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>
      <label className="block text-xs font-semibold text-ink-soft">
        Note (optional)
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={2000}
          placeholder="e.g. Hotels and guide confirmed, prices checked."
          className={`${inputCls} mt-1 h-auto py-2`}
        />
      </label>
      <button
        type="submit"
        disabled={disabled || request.isPending || !chosen}
        title={disabled ? "Save or discard your changes first" : undefined}
        className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-lagoon-deep disabled:opacity-50"
      >
        {request.isPending ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Send size={14} />
        )}
        {again ? "Send for approval again" : "Send for approval"}
      </button>
      {request.error && (
        <p role="alert" className="text-sm text-red-600">
          {request.error.message}
        </p>
      )}
    </form>
  );
}

/** The approver's answer: approve, or send back with a comment. */
function RespondForm({ booking }: { booking: BookingDetail }) {
  const [note, setNote] = useState("");
  const [needComment, setNeedComment] = useState(false);
  const respond = useRespondToApproval();
  const busy = respond.isPending;

  function answer(decision: "approve" | "return") {
    if (decision === "return" && !note.trim()) {
      setNeedComment(true);
      return;
    }
    respond.mutate(
      { bookingId: booking.id, decision, note },
      { onSuccess: () => setNote("") },
    );
  }

  return (
    <div className="mt-3 space-y-2">
      <label className="block text-xs font-semibold text-ink-soft">
        Comment {needComment ? "(needed to send it back)" : "(optional)"}
        <textarea
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setNeedComment(false);
          }}
          rows={2}
          maxLength={2000}
          aria-invalid={needComment}
          placeholder="What looks good, or what to change."
          className={`${inputCls} mt-1 h-auto py-2`}
        />
      </label>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => answer("approve")}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-lagoon-deep disabled:opacity-50"
        >
          {busy && respond.variables?.decision === "approve" ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <BadgeCheck size={14} />
          )}
          Approve
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => answer("return")}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:ring-ink/40 disabled:opacity-50"
        >
          {busy && respond.variables?.decision === "return" ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <RotateCcw size={14} />
          )}
          Send back
        </button>
      </div>
      {respond.error && (
        <p role="alert" className="text-sm text-red-600">
          {respond.error.message}
        </p>
      )}
    </div>
  );
}

/**
 * Side panel: staff send the booking to an owner or manager once the quote
 * and itinerary are checked; the approver answers here. Sending the quote and
 * confirming stay locked for staff until it's approved.
 */
export function ApprovalPanel({
  booking,
  unsavedChanges,
}: {
  booking: BookingDetail;
  unsavedChanges: boolean;
}) {
  const { userId, role, isApprover } = useMyMembership();
  const withdraw = useWithdrawApproval();
  const [showHistory, setShowHistory] = useState(false);

  const approval = booking.approval;
  if (!approval || !role) return null;
  const current = approval.current;
  const stage = inApprovalStage(booking);

  // Owners and managers don't need approval: only show the panel when
  // something has happened, or it's waiting on them.
  if (isApprover && !current) return null;
  if (!stage && !current) return null;

  const pending = current?.status === "pending";
  const iAmApprover = pending && current?.approver?.id === userId;
  const canWithdraw =
    pending && (current?.requestedBy?.id === userId || isApprover);
  const canRequest =
    stage &&
    !isApprover &&
    (!current || !["pending", "approved"].includes(current.status));
  const earlier = approval.history.slice(1);

  return (
    <section
      aria-labelledby="approval-heading"
      className={`rounded-2xl border bg-white p-5 ${
        iAmApprover ? "border-marigold" : "border-line"
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2
          id="approval-heading"
          className="inline-flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-ink-soft"
        >
          <ShieldCheck size={14} aria-hidden="true" /> Approval
        </h2>
        {current && <StatusPill status={current.status} />}
      </div>

      {current ? (
        <EntryStory entry={current} />
      ) : (
        <p className="text-sm text-ink-soft">
          When the quote and itinerary are checked, send the booking to an owner
          or manager. The quote can be sent and the booking confirmed once
          it&apos;s approved.
        </p>
      )}

      {current?.status === "outdated" && (
        <p className="mt-2 text-sm text-ink-soft">
          The booking was changed after it was approved, so it needs approving
          again.
        </p>
      )}

      {iAmApprover && stage && <RespondForm booking={booking} />}

      {canWithdraw && !iAmApprover && (
        <button
          type="button"
          disabled={withdraw.isPending}
          onClick={() => withdraw.mutate(booking.id)}
          className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold text-ink-soft ring-1 ring-inset ring-line hover:text-ink hover:ring-ink/40 disabled:opacity-50"
        >
          {withdraw.isPending && <Loader2 size={13} className="animate-spin" />}
          Withdraw request
        </button>
      )}
      {withdraw.error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {withdraw.error.message}
        </p>
      )}

      {canRequest && (
        <RequestForm
          booking={booking}
          disabled={unsavedChanges}
          again={!!current}
        />
      )}

      {earlier.length > 0 && (
        <div className="mt-4 border-t border-line pt-3">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="text-xs font-semibold text-lagoon-deep hover:underline"
          >
            {showHistory
              ? "Hide earlier requests"
              : `Earlier requests · ${earlier.length}`}
          </button>
          {showHistory && (
            <ol className="mt-3 space-y-4">
              {earlier.map((e) => (
                <li key={e.id} className="space-y-2">
                  <StatusPill status={e.status} />
                  <EntryStory entry={e} />
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}
