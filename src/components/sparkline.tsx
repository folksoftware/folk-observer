import { useId } from "react";
import { isoDay } from "@/lib/apps/days";
import { formatCount } from "@/lib/apps/format";

const WIDTH = 200;
const HEIGHT = 28;
// Vertical room for the stroke; none sideways, so the line meets the column edges.
const PAD = 2;
// Below this share of the peak the average line would sit on the baseline.
const MIN_AVERAGE = 0.15;

/**
 * Values on the series' own linear scale, zero to peak, drawn in
 * `currentColor` so it follows the row's hover colour. It stretches to
 * whatever box CSS gives it; strokes and the end dot keep their size. A dotted
 * line marks the average (the ranking's "daily") when it clears the baseline.
 * The peak is in the
 * `<title>`, which browsers show on hover.
 */
export function Sparkline({
  values,
  times,
  className,
}: {
  values: number[];
  /** Unix seconds of each value's day, aligned with `values`. */
  times: number[];
  className?: string;
}) {
  // Per instance: a gradient's currentColor resolves where the gradient sits.
  const fillId = useId();
  const peak = Math.max(...values);
  const scale = Math.max(peak, 1);
  const peakDay = times[values.indexOf(peak)] ?? 0;
  const average = values.reduce((sum, v) => sum + v, 0) / values.length;
  const last = values.length - 1;
  const x = (i: number) => (i * WIDTH) / last;
  const y = (v: number) => HEIGHT - PAD - (v / scale) * (HEIGHT - 2 * PAD);
  const line = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const base = HEIGHT - PAD;
  const end = `${x(last).toFixed(1)} ${y(values[last] ?? 0).toFixed(1)}`;

  return (
    <svg className={className} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none">
      <title>{peak > 0 ? `peak ${formatCount(peak)} on ${isoDay(peakDay)}` : "no activity"}</title>
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity={0.22} />
          <stop offset="1" stopColor="currentColor" stopOpacity={0.02} />
        </linearGradient>
      </defs>
      <polygon points={`${x(0)},${base} ${line} ${x(last)},${base}`} fill={`url(#${fillId})`} />
      {average >= MIN_AVERAGE * peak && peak > 0 && (
        <line
          x1={0}
          x2={WIDTH}
          y1={y(average)}
          y2={y(average)}
          stroke="currentColor"
          strokeWidth={1}
          strokeDasharray="1 3"
          opacity={0.45}
          vectorEffect="non-scaling-stroke"
        />
      )}
      <polyline
        points={line}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.25}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {/* A zero-length round-capped stroke: a dot that stays round when the box stretches. */}
      <path
        d={`M${end}h0`}
        stroke="currentColor"
        strokeWidth={3.5}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
