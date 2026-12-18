import { isoDay } from "@/lib/apps/days";
import styles from "./history-chart.module.css";

const HEIGHT = 100;
const count = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

/** Trailing mean over `window` values; shorter at the start. */
const movingAverage = (values: number[], window: number) =>
  values.map((_, i) => {
    const slice = values.slice(Math.max(0, i - window + 1), i + 1);
    return slice.reduce((sum, v) => sum + v, 0) / slice.length;
  });

/**
 * One value per day as an area, with an optional trailing average on top.
 * Hovering a day shows its value in the band's `<title>`. `zero` starts the
 * scale at 0; without it the scale spans the values, for counts that only
 * ever grow by a little.
 */
export function HistoryChart({
  days,
  values,
  label,
  zero = true,
  average,
}: {
  /** Unix seconds, one per value, consecutive days. */
  days: number[];
  values: number[];
  /** Names the value in each day's hover text. */
  label: string;
  zero?: boolean;
  /** Days in the trailing average line. */
  average?: number;
}) {
  const max = Math.max(...values);
  const min = zero ? 0 : Math.min(...values);
  const span = Math.max(max - min, 1);
  const width = values.length;
  // Each day is a 1-unit column; points sit in its middle.
  const x = (i: number) => i + 0.5;
  const y = (v: number) => HEIGHT - ((v - min) / span) * HEIGHT;
  const points = (series: number[]) =>
    series.map((v, i) => `${x(i)},${y(v).toFixed(2)}`).join(" ");
  const line = points(values);

  return (
    <figure className={styles.chart}>
      <div className={styles.plot}>
        <svg
          viewBox={`0 0 ${width} ${HEIGHT}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`${label} per day, ${isoDay(days[0] as number)} to ${isoDay(days.at(-1) as number)}: ${count.format(min)} to ${count.format(max)}`}
        >
          <polygon
            points={`${x(0)},${HEIGHT} ${line} ${x(width - 1)},${HEIGHT}`}
            className={styles.area}
          />
          <polyline
            points={line}
            className={average ? styles.daily : styles.line}
          />
          {average && (
            <polyline
              points={points(movingAverage(values, average))}
              className={styles.line}
            />
          )}
          {values.map((v, i) => (
            <rect
              key={days[i]}
              className={styles.day}
              x={i}
              y={0}
              width={1}
              height={HEIGHT}
            >
              <title>{`${isoDay(days[i] as number)}: ${count.format(v)} ${label}`}</title>
            </rect>
          ))}
        </svg>
        <span className={`${styles.y} ${styles.top}`}>{count.format(max)}</span>
        <span className={`${styles.y} ${styles.bottom}`}>
          {count.format(min)}
        </span>
      </div>
      <figcaption className={styles.x}>
        <span>{isoDay(days[0] as number)}</span>
        {average && <span>line: {average}-day average</span>}
        <span>{isoDay(days.at(-1) as number)}</span>
      </figcaption>
    </figure>
  );
}
