"use client";

import { useState } from "react";
import { Library } from "lucide-react";
import { Modal } from "@/src/features/hotel/ui/Modal";
import type { LibraryKind } from "../types/library";
import { LibraryPicker } from "./LibraryPicker";

/** "Import from library" next to a list page's Add button. */
export function ImportFromLibraryButton({ kind }: { kind: LibraryKind }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-semibold text-ink ring-1 ring-line ring-inset transition-colors hover:ring-ink/40"
      >
        <Library size={16} aria-hidden="true" /> Import from library
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Import from the library"
        description="Ready-made hotels, services and itineraries from across Bhutan. Pick what you use."
      >
        {open && (
          <LibraryPicker
            initialKind={kind}
            onCancel={() => setOpen(false)}
            onDone={() => setOpen(false)}
          />
        )}
      </Modal>
    </>
  );
}
