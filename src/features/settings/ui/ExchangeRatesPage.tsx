"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import type { RateMode } from "../types/exchangeRate";
import { inputCls } from "../../shared/components/FormBits";
import {
  useExchangeRates,
  useLiveRates,
  useRateMode,
  useSaveExchangeRates,
  useSetRateMode,
} from "../hooks/useExchangeRates";
import type { ExchangeRate } from "../types/exchangeRate";

/** inputCls without its w-full, for boxes with their own width (w-full would win and squash neighbours). */
const sizedInputCls = inputCls.replace(/\bw-full\b/, "").trim();

/** Suggested when the agency has none yet. INR is pegged 1:1 to BTN. */
const SUGGESTED = [
  { currency: "USD", btnPerUnit: "" },
  { currency: "INR", btnPerUnit: "1" },
  { currency: "EUR", btnPerUnit: "" },
];

type Row = { key: string; currency: string; btnPerUnit: string };

let seq = 0;
const key = () => `r-${++seq}`;
const toRows = (rates: ExchangeRate[]): Row[] =>
  (rates.length
    ? rates.map((r) => ({
        currency: r.currency,
        btnPerUnit: String(Number(r.btnPerUnit)),
      }))
    : SUGGESTED
  ).map((r) => ({ ...r, key: key() }));

const sameRows = (a: Row[], b: Row[]) =>
  JSON.stringify(
    a.map(({ currency, btnPerUnit }) => [
      currency.trim().toUpperCase(),
      Number(btnPerUnit),
    ]),
  ) ===
  JSON.stringify(
    b.map(({ currency, btnPerUnit }) => [
      currency.trim().toUpperCase(),
      Number(btnPerUnit),
    ]),
  );

export function ExchangeRatesPage() {
  const { data: mode } = useRateMode();
  const { data: rates, isPending, error } = useExchangeRates();
  const save = useSaveExchangeRates();
  const [rows, setRows] = useState<Row[]>([]);
  const [base, setBase] = useState<Row[]>([]);
  const [rowError, setRowError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Fill the form only when the saved rates actually change (first load or
  // after saving). Depending on `rates` itself would reset the rows on every
  // re-render if the hook hands back a new array each time — wiping typing.
  const ratesKey = rates ? JSON.stringify(rates) : null;
  useEffect(() => {
    if (!rates) return;
    const r = toRows(rates);
    setRows(r);
    setBase(rates.length ? r : []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ratesKey]);

  const dirty = !sameRows(rows, base);

  function update(k: string, patch: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.key === k ? { ...r, ...patch } : r)));
    setSaved(false);
  }

  function onSave() {
    const cleaned = rows
      .map((r) => ({
        currency: r.currency.trim().toUpperCase(),
        btnPerUnit: r.btnPerUnit.trim(),
      }))
      .filter((r) => r.currency || r.btnPerUnit);

    const bad = cleaned.find(
      (r) =>
        !/^[A-Z]{3}$/.test(r.currency) ||
        r.currency === "BTN" ||
        !(Number(r.btnPerUnit) > 0),
    );
    if (bad) {
      setRowError(
        bad.currency === "BTN"
          ? "BTN is always 1; remove that row."
          : !/^[A-Z]{3}$/.test(bad.currency)
            ? `"${bad.currency || "?"}" isn't a 3-letter currency code.`
            : `Enter a rate above 0 for ${bad.currency}.`,
      );
      return;
    }
    if (new Set(cleaned.map((r) => r.currency)).size !== cleaned.length) {
      setRowError("Each currency can only appear once.");
      return;
    }
    setRowError(null);
    save.mutate(cleaned, { onSuccess: () => setSaved(true) });
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Exchange rates
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          Room, vehicle, guide and service rates, and the SDF and visa fees, are
          converted into each booking&apos;s currency with these.
        </p>
      </div>

      <ModePicker mode={mode} />

      {mode === "live" ? (
        <LiveRatesCard
          manualCurrencies={(rates ?? []).map((r) => r.currency)}
        />
      ) : (
        <>
          <div className="rounded-2xl border border-line bg-white">
            {isPending ? (
              <div className="space-y-3 p-5">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-10 animate-pulse rounded-lg bg-mist"
                  />
                ))}
              </div>
            ) : error ? (
              <p className="p-5 text-sm text-red-700">
                Couldn&apos;t load exchange rates: {error.message}
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-line px-5 py-3 text-xs font-semibold uppercase tracking-wide text-ink-soft">
                  <span>1 unit of</span>
                  <span>equals, in BTN</span>
                </div>

                <ul className="divide-y divide-line">
                  <li className="flex items-center gap-3 px-5 py-3 text-sm text-ink-soft">
                    <span className="w-24 font-mono font-semibold">BTN</span>
                    <span className="flex-1 text-right">1 (always)</span>
                    <span className="size-9" aria-hidden="true" />
                  </li>
                  {rows.map((r) => (
                    <li
                      key={r.key}
                      className="flex items-center gap-3 px-5 py-2.5"
                    >
                      <input
                        aria-label="Currency code"
                        value={r.currency}
                        onChange={(e) =>
                          update(r.key, {
                            currency: e.target.value.toUpperCase(),
                          })
                        }
                        maxLength={3}
                        placeholder="USD"
                        className={`${sizedInputCls} w-24 shrink-0 font-mono font-semibold uppercase`}
                      />
                      <span className="text-sm text-ink-soft">=</span>
                      <input
                        aria-label={`BTN per 1 ${r.currency || "unit"}`}
                        inputMode="decimal"
                        value={r.btnPerUnit}
                        onChange={(e) => {
                          // Digits and one decimal point only (85, 85.25).
                          const v = e.target.value.replace(/[^\d.]/g, "");
                          if (/^\d*\.?\d*$/.test(v))
                            update(r.key, { btnPerUnit: v });
                        }}
                        placeholder="e.g. 85"
                        className={`${inputCls} min-w-0 flex-1 text-right font-semibold tabular-nums`}
                      />
                      <span className="text-sm font-semibold text-ink-soft">
                        BTN
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setRows((rs) => rs.filter((x) => x.key !== r.key))
                        }
                        aria-label={`Remove ${r.currency || "row"}`}
                        className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-soft hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-col gap-3 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() =>
                      setRows((rs) => [
                        ...rs,
                        { key: key(), currency: "", btnPerUnit: "" },
                      ])
                    }
                    className="inline-flex h-9 items-center gap-1.5 self-start rounded-full px-4 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:ring-ink/40"
                  >
                    <Plus size={15} /> Add currency
                  </button>
                  <div className="flex items-center gap-3">
                    {saved && !dirty && (
                      <span className="text-sm text-lagoon-deep">Saved</span>
                    )}
                    <button
                      type="button"
                      onClick={onSave}
                      disabled={save.isPending || (!dirty && base.length > 0)}
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-lagoon-deep disabled:opacity-50"
                    >
                      {save.isPending && (
                        <Loader2 size={15} className="animate-spin" />
                      )}
                      Save rates
                    </button>
                  </div>
                </div>

                {(rowError || save.error) && (
                  <p
                    role="alert"
                    className="mx-5 mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                  >
                    {rowError ?? save.error?.message}
                  </p>
                )}
              </>
            )}
          </div>

          <p className="mt-4 text-xs text-ink-soft">
            Example: with 1 USD = 85 BTN, a room costing Nu. 7,500 is $88.24 on
            a USD booking. Bookings keep the rate they were priced at, so
            changing a rate here never changes an existing quote.
          </p>
        </>
      )}
    </div>
  );
}

const MODES: { value: RateMode; label: string; description: string }[] = [
  {
    value: "manual",
    label: "Manual rates",
    description:
      "Your own rates, for example your bank's. Prices are worked out when a line is added and don't move.",
  },
  {
    value: "live",
    label: "Live rates",
    description:
      "Each day's market rate. Bookings follow it until the quote is sent, then the rate is locked on the booking.",
  },
];

/** Manual or live: one or the other, never both. */
function ModePicker({ mode }: { mode: RateMode | undefined }) {
  const setMode = useSetRateMode();
  const [pending, setPending] = useState<RateMode | null>(null);
  const shown = pending ?? mode;

  function choose(next: RateMode) {
    if (next === mode || setMode.isPending) return;
    setPending(next);
    setMode.mutate(next, { onSettled: () => setPending(null) });
  }

  return (
    <fieldset className="mb-5">
      <legend className="mb-2 text-sm font-semibold text-ink">
        Which rates to use
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {MODES.map((m) => {
          const on = shown === m.value;
          return (
            <label
              key={m.value}
              className={`flex cursor-pointer gap-3 rounded-2xl border bg-white p-4 transition-colors ${
                on
                  ? "border-lagoon-deep ring-1 ring-lagoon-deep"
                  : "border-line hover:border-ink/30"
              } ${!mode ? "opacity-60" : ""}`}
            >
              <input
                type="radio"
                name="rate-mode"
                value={m.value}
                checked={on}
                disabled={!mode || setMode.isPending}
                onChange={() => choose(m.value)}
                className="mt-0.5 size-4 shrink-0 accent-lagoon-deep"
              />
              <span>
                <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                  {m.label}
                  {pending === m.value && (
                    <Loader2 size={13} className="animate-spin text-ink-soft" />
                  )}
                </span>
                <span className="mt-0.5 block text-xs text-ink-soft">
                  {m.description}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      {setMode.error ? (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {setMode.error.message}
        </p>
      ) : (
        setMode.isSuccess && (
          <p className="mt-2 text-sm text-lagoon-deep">
            {mode === "live"
              ? "Switched to live rates. Open inquiries now use today's rates; quoted and confirmed bookings keep theirs."
              : "Switched to manual rates. Open inquiries now use your rates below; locked bookings keep theirs."}
          </p>
        )
      )}
    </fieldset>
  );
}

/** Shown first; the agency's own currencies are added to these. */
const COMMON = ["USD", "EUR", "GBP", "INR", "AUD", "SGD", "JPY", "THB", "CNY"];

/** Live mode: today's market rates, read-only. */
function LiveRatesCard({ manualCurrencies }: { manualCurrencies: string[] }) {
  const { data: live, isPending, error } = useLiveRates(true);
  const currencies = [...new Set([...COMMON, ...manualCurrencies])];

  return (
    <>
      <div className="rounded-2xl border border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
            Today&apos;s market rates
          </span>
          {live && (
            <span className="text-xs text-ink-soft">
              Rates from{" "}
              {new Date(`${live.date}T00:00:00Z`).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              })}
              , updated daily
            </span>
          )}
        </div>
        {isPending ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-8 animate-pulse rounded-lg bg-mist" />
            ))}
          </div>
        ) : error || !live ? (
          <p role="alert" className="p-5 text-sm text-red-700">
            {error?.message ??
              "Today's rates aren't available yet. Try again in a few minutes."}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            <li className="flex items-center justify-between px-5 py-3 text-sm text-ink-soft">
              <span className="font-mono font-semibold">BTN</span>
              <span>1 (always)</span>
            </li>
            {currencies.map((c) => (
              <li
                key={c}
                className="flex items-center justify-between px-5 py-3 text-sm"
              >
                <span className="font-mono font-semibold text-ink">1 {c}</span>
                <span className="tabular-nums text-ink">
                  {live.btnPerUnit[c] ? (
                    <>
                      <span className="font-semibold">
                        {String(Number(live.btnPerUnit[c]))}
                      </span>{" "}
                      <span className="text-ink-soft">BTN</span>
                    </>
                  ) : (
                    <span className="text-ink-soft">No market rate</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-4 text-xs text-ink-soft">
        Mid-market rates; your bank&apos;s rate may differ a little. BTN follows
        INR 1:1. Other currencies convert at their market rate too.{" "}
        {live && (
          <a
            href={live.source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-ink"
          >
            Rates By {live.source.name}
          </a>
        )}
      </p>
    </>
  );
}
