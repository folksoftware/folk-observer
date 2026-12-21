import { cell } from "@/components/ui/table";
import { formatShare } from "@/lib/apps/format";
import { type Mix, writesOf } from "@/lib/apps/writes";
import styles from "./mix-bar.module.css";

const PARTS = ["creates", "updates", "deletes"] as const;

export const MIX_LABEL = "c/u/d";

/** The column label over `MixBar` cells. */
export const MixLabel = () => (
  <span className={cell.wide} title={PARTS.join(", ")}>
    {MIX_LABEL}
  </span>
);

/** Creates, updates and deletes as shares of one bar; the numbers are in its title. */
export function MixBar({ mix }: { mix: Mix }) {
  const total = Math.max(writesOf(mix), 1);
  const title = PARTS.map((part) => `${part} ${formatShare(mix[part] / total)}`).join(" · ");

  return (
    <span className={styles.bar} title={title}>
      {PARTS.map((part) => (
        <span
          key={part}
          className={styles[part]}
          style={{ width: `${(mix[part] / total) * 100}%` }}
        />
      ))}
    </span>
  );
}
