"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Download, Eye, Loader2, X } from "lucide-react";
import { QuoteView } from "../../quote-public/PublicQuotePage";
import { QUOTE_LAYOUT_LABEL, type PublicQuote } from "../types/quote";

/**
 * The quote before it's sent, exactly as the customer's page will show it, in
 * the layout chosen in the dialog (no switch here, to keep one control).
 * Full screen, above the Send quote dialog; Escape or Close returns to it.
 */
export function QuotePreview({
  quote,
  customerName,
  onClose,
  onDownload,
}: {
  quote: PublicQuote;
  customerName: string;
  onClose: () => void;
  /** Downloads the draft PDF in the quote's layout. */
  onDownload: () => Promise<void>;
}) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const layout = quote.snapshot.layout ?? "images";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function download() {
    setDownloading(true);
    setError(null);
    try {
      await onDownload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't create the PDF");
    } finally {
      setDownloading(false);
    }
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quote preview"
      className="fixed inset-0 z-[60] overflow-y-auto bg-paper"
    >
      <div className="sticky top-0 z-10 border-b border-line bg-white px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-2 text-sm text-ink">
            <Eye size={15} className="shrink-0 text-lagoon-deep" />
            <span className="truncate">
              <span className="font-semibold">
                Preview · {QUOTE_LAYOUT_LABEL[layout]}
              </span>{" "}
              · version {quote.version} · what {customerName} will see. Nothing
              is sent yet.
            </span>
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={download}
              disabled={downloading}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-lagoon-deep disabled:opacity-60"
            >
              {downloading ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Download size={15} aria-hidden="true" />
              )}
              {downloading ? "Preparing PDF…" : "Download PDF"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:ring-ink/40"
            >
              <X size={15} aria-hidden="true" /> Close
            </button>
          </div>
        </div>
        {error && (
          <p className="mt-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
      </div>
      <QuoteView quote={quote} token={null} />
    </div>,
    document.body,
  );
}
