"use client";

import { useState } from "react";
import { Library } from "lucide-react";
import { Modal } from "@/src/features/hotel/ui/Modal";
import { KIND_LABEL, type LibraryKind } from "../types/library";
import { LibraryPicker } from "./LibraryPicker";

const DESCRIPTION: Record<LibraryKind, string> = {
  hotel:
    "Ready-made hotels from across Bhutan, with their rooms. Pick the ones you use.",
  service:
    "Ready-made services like transfers, permits and activities. Pick the ones you use.",
  itinerary:
    "Ready-made day-by-day trips. Each brings its hotels and services along.",
};

/** "Import hotels" (or services, itineraries) next to a list page's Add button: that kind only. */
export function ImportFromLibraryButton({ kind }: { kind: LibraryKind }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-semibold text-ink ring-1 ring-line ring-inset transition-colors hover:ring-ink/40"
      >
        <Library size={16} aria-hidden="true" /> Import{" "}
        {KIND_LABEL[kind].many.toLowerCase()}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Import ${KIND_LABEL[kind].many.toLowerCase()} from the library`}
        description={DESCRIPTION[kind]}
      >
        {open && (
          <LibraryPicker
            only={kind}
            onCancel={() => setOpen(false)}
            onDone={() => setOpen(false)}
          />
        )}
      </Modal>
    </>
  );
}
