import Link from "next/link";
import styles from "./table.module.css";

/** Row class for the head's siblings: links, summaries or plain divs. */
export const tableRow = styles.row;

/** Cell classes. `wide` cells drop out below 560px. */
export const cell = {
  text: styles.text,
  num: styles.num,
  strong: styles.strong,
  faint: styles.faint,
  wide: styles.wide,
  trend: styles.trend,
};

/**
 * A grid table in mono type. `className` sets `--columns`, shared by the head
 * and every row; `compact` is smaller and tighter, for tables inside rows.
 */
export function Table({
  className,
  compact = false,
  children,
}: {
  className: string;
  compact?: boolean;
  children: React.ReactNode;
}) {
  const classes = [styles.table, compact && styles.compact, className].filter(Boolean);

  return <div className={classes.join(" ")}>{children}</div>;
}

/** Scrolls a long table under its labels, on a raised surface; `className` caps the height. */
export function TableScroll({
  className,
  children,
}: {
  className: string;
  children: React.ReactNode;
}) {
  return <div className={`${styles.scroll} ${className}`}>{children}</div>;
}

/** The column labels. Links in it are sort options, the current one with `aria-current`. */
export function TableHead({ children }: { children: React.ReactNode }) {
  return <div className={`${styles.row} ${styles.head}`}>{children}</div>;
}

/** Classes of a number cell; the sorted column's values stand out. */
export const numCell = (sorted: boolean) =>
  sorted ? `${styles.num} ${styles.strong}` : styles.num;

/** A column label that sorts the table by it. */
export function SortLabel({
  href,
  current,
  children,
}: {
  href: string;
  current: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} aria-current={current ? "page" : undefined}>
      {children}
    </Link>
  );
}

/** The rows as a list, numbered from `start`. */
export function TableRows({ start, children }: { start?: number; children: React.ReactNode }) {
  return (
    <ol className={styles.rows} start={start}>
      {children}
    </ol>
  );
}
