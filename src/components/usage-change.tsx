import { formatChange } from "@/lib/apps/format";
import type { Range } from "@/lib/apps/range";
import { rangeAverage, rangeChange, type UsageApp } from "@/lib/apps/usage";
import styles from "./usage-change.module.css";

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
      {formatChange(value)}
    </span>
  );
}
