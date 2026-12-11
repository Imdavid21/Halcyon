"use client";

/** A text meter: [|||||||.........] */
export function Meter({ value, max, cap, width = 28 }: { value: number; max: number; cap?: number; width?: number }) {
  const filled = Math.round(Math.min(1, max > 0 ? value / max : 0) * width);
  const capAt = cap != null && max > 0 ? Math.round((cap / max) * width) : width;
  const cells = Array.from({ length: width }, (_, i) => (i < filled ? (cap == null ? "ok" : i >= capAt ? "bad" : i >= capAt * 0.75 ? "warn" : "ok") : "off"));
  return (
    <span className="meter" aria-hidden="true">
      [{cells.map((c, i) => <i key={i} className={c}>{c === "off" ? "." : "|"}</i>)}]
    </span>
  );
}
