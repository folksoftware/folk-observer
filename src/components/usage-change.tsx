import { formatChange } from "@/lib/apps/format";
import type { Range } from "@/lib/apps/range";
import { rangeAverage, rangeChange, type UsageApp } from "@/lib/apps/usage";
import styles from "./usage-change.module.css";

/** The range's change, coloured; a "new" tag when only it had activity, "-" when neither did. */
export function UsageChange({ app, range }: { app: UsageApp; range: Range }) {
  const value = rangeChange(app, range);

  if (value === null) {
    return rangeAverage(app, range) > 0 ? (
      <span className={styles.new}>new</span>
    ) : (
      <span className={styles.faint}>-</span>
    );
  }

  return (
    <span className={value > 0 ? styles.up : value < 0 ? styles.down : styles.faint}>
      {formatChange(value)}
    </span>
  );
}
