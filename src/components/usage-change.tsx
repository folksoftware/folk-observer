import type { Range } from "@/lib/apps/range";
import { rangeAverage, rangeChange, type UsageApp } from "@/lib/apps/usage";
import styles from "./usage-change.module.css";

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const tenths = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
});

/** Averages of small apps are fractions of an account, so keep one decimal below 10. */
export const formatAverage = (value: number) =>
  value === 0 ? "0" : value < 10 ? tenths.format(value) : whole.format(value);

/** The range's change, coloured; "new" when only it had activity, "-" when neither did. */
export function UsageChange({ app, range }: { app: UsageApp; range: Range }) {
  const value = rangeChange(app, range);
  if (value === null) {
    const label = rangeAverage(app, range) > 0 ? "new" : "-";
    return <span className={styles.faint}>{label}</span>;
  }
  return (
    <span
      className={value > 0 ? styles.up : value < 0 ? styles.down : styles.faint}
    >
      {percent.format(value)}
    </span>
  );
}
