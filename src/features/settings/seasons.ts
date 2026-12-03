/** Hotel season helpers shared by settings, room form and bookings. */

export const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export const DEFAULT_HIGH_SEASON = [3, 4, 5, 9, 10, 11];

/** [3,4,5,9,10,11] → "Mar–May, Sep–Nov". Wraps around the year (Dec–Feb). */
export function describeMonths(months: number[]) {
  const set = new Set(months);
  if (set.size === 0) return "none";
  if (set.size === 12) return "all year";
  // Start a run just after a month that's not in the set, so Dec–Feb stays together.
  const start = [...Array(12)].findIndex(
    (_, i) => set.has(i + 1) && !set.has(((i + 11) % 12) + 1),
  );
  const runs: [number, number][] = [];
  for (let k = 0; k < 12; k++) {
    const m = ((start + k) % 12) + 1;
    if (!set.has(m)) continue;
    const last = runs[runs.length - 1];
    if (last && (last[1] % 12) + 1 === m) last[1] = m;
    else runs.push([m, m]);
  }
  return runs
    .map(([a, b]) =>
      a === b ? MONTHS[a - 1] : `${MONTHS[a - 1]}–${MONTHS[b - 1]}`,
    )
    .join(", ");
}

export function lowSeasonMonths(high: number[]) {
  return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(
    (m) => !high.includes(m),
  );
}
