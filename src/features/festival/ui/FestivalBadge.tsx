import type { FestivalSize } from "../types/festival";

const STYLE: Record<FestivalSize, string> = {
  major: "bg-marigold-tint text-amber-800",
  local: "bg-lagoon-tint text-lagoon-deep",
  small: "bg-mist text-ink-soft",
};

const LABEL: Record<FestivalSize, string> = {
  major: "Major",
  local: "Local",
  small: "Small",
};

/** The festival's size as a coloured pill. */
export function FestivalSizeBadge({ size }: { size: FestivalSize }) {
  return (
    <span
      className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold ${STYLE[size]}`}
    >
      {LABEL[size]}
    </span>
  );
}
