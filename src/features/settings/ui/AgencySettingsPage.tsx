"use client";

import { useRef, useState } from "react";
import { ImageUp, Loader2, Trash2 } from "lucide-react";
import { authClient } from "@/src/lib/auth-client";
import {
  LOGO_TYPES,
  MAX_LOGO_BYTES,
  removeLogo,
  uploadLogo,
} from "../api/agencyLogo";

/** Tell every part of the app that shows the agency (switcher, pages) to refetch. */
function refreshAgency() {
  authClient.$store.notify("$listOrg");
  authClient.$store.notify("$activeOrgSignal");
}

export function AgencySettingsPage() {
  const { data: agency, isPending } = authClient.useActiveOrganization();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const busy = progress !== null || removing;

  async function onPick(file: File | undefined) {
    if (input.current) input.current.value = ""; // allow picking the same file again
    if (!file) return;
    setError(null);
    setSaved(null);
    if (!LOGO_TYPES.includes(file.type))
      return setError("Use a PNG, JPG or WebP image.");
    if (file.size > MAX_LOGO_BYTES)
      return setError("The logo can be at most 2 MB. Try a smaller image.");
    setProgress(0);
    try {
      await uploadLogo(file, setProgress);
      refreshAgency();
      setSaved(
        "Logo saved. It now shows on your quotes, receipts and dashboard.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setProgress(null);
    }
  }

  async function onRemove() {
    setError(null);
    setSaved(null);
    setRemoving(true);
    try {
      await removeLogo();
      refreshAgency();
      setSaved("Logo removed. Your agency's first letter shows instead.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRemoving(false);
    }
  }

  const logo = agency?.logo;

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Agency</h1>
        <p className="mt-1 text-sm text-ink-soft">
          How your agency appears to customers and your team.
        </p>
      </div>

      <section className="rounded-2xl border border-line bg-white p-6">
        <h2 className="font-semibold text-ink">Logo</h2>
        <p className="mt-0.5 text-sm text-ink-soft">
          Shown on your quotes, payment receipts and in the dashboard.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-5">
          <div className="grid size-28 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white ring-1 ring-line">
            {isPending ? (
              <div className="size-full animate-pulse bg-mist" />
            ) : logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logo}
                alt={`${agency?.name ?? "Agency"} logo`}
                className="size-full object-contain p-2"
              />
            ) : (
              <span
                aria-hidden="true"
                className="grid size-full place-items-center bg-ink text-4xl font-bold text-white"
              >
                {agency?.name?.charAt(0).toUpperCase() ?? "?"}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">{agency?.name ?? "…"}</p>
            <p className="mt-0.5 text-xs text-ink-soft">
              PNG, JPG or WebP, up to 2 MB. A square logo on a white or
              transparent background looks best.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                ref={input}
                type="file"
                accept={LOGO_TYPES.join(",")}
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => onPick(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => input.current?.click()}
                disabled={busy || isPending}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-lagoon-deep disabled:opacity-60"
              >
                {progress !== null ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <ImageUp size={15} aria-hidden="true" />
                )}
                {progress !== null
                  ? `Uploading ${Math.round(progress * 100)}%`
                  : logo
                    ? "Replace logo"
                    : "Upload logo"}
              </button>
              {logo && (
                <button
                  type="button"
                  onClick={onRemove}
                  disabled={busy}
                  className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold text-ink-soft ring-1 ring-inset ring-line hover:text-red-700 hover:ring-red-200 disabled:opacity-60"
                >
                  {removing ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Trash2 size={15} aria-hidden="true" />
                  )}
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        {saved && !error && (
          <p role="status" className="mt-4 text-sm text-lagoon-deep">
            {saved}
          </p>
        )}
      </section>
    </div>
  );
}
