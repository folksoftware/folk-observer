import { isoDay } from "@/lib/apps/days";
import { formatCount } from "@/lib/apps/format";

const WIDTH = 200;
const HEIGHT = 28;
// Vertical room for the stroke; none sideways, so the line meets the column edges.
const PAD = 2;

/**
 * Values on the series' own linear scale, zero to peak, drawn in
 * `currentColor` so it follows the row's hover colour. It stretches to
 * whatever box CSS gives it; the stroke keeps its width. The peak is in the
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
  const peak = Math.max(...values);
  const scale = Math.max(peak, 1);
  const peakDay = times[values.indexOf(peak)] ?? 0;
  const last = values.length - 1;
  const x = (i: number) => (i * WIDTH) / last;
  const y = (v: number) => HEIGHT - PAD - (v / scale) * (HEIGHT - 2 * PAD);
  const line = values
    .map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`)
    .join(" ");
  const base = HEIGHT - PAD;

  return (
    <svg
      className={className}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
    >
      <title>
        {peak > 0
          ? `peak ${formatCount(peak)} on ${isoDay(peakDay)}`
          : "no activity"}
      </title>
      <polygon
        points={`${x(0)},${base} ${line} ${x(last)},${base}`}
        fill="currentColor"
        opacity={0.15}
      />
      <polyline
        points={line}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.25}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
