import Link from "next/link";
import styles from "./list.module.css";

/** Bordered list of `Row`s. */
export function List({ children }: { children: React.ReactNode }) {
  return <ul className={styles.list}>{children}</ul>;
}

/**
 * One list entry, owning its own `li` so the separator rule stays inside this
 * module. With `href` the whole row is the anchor; without, it is inert - the
 * home page's lexicon list has nowhere to navigate to.
 */
export function Row({
  href,
  children,
}: {
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <li className={styles.item}>
      {href ? (
        <Link className={styles.row} href={href}>
          {children}
        </Link>
      ) : (
        <span className={styles.row}>{children}</span>
      )}
    </li>
  );
}

/** The row's primary value. */
export function RowLabel({ children }: { children: React.ReactNode }) {
  return <span className={styles.label}>{children}</span>;
}

/** Dimmed secondary detail on a row. */
export function RowNote({ children }: { children: React.ReactNode }) {
  return <span className={styles.note}>{children}</span>;
}

/** Trailing cluster of notes and pills, wrapping as one unit on narrow screens. */
export function RowMeta({ children }: { children: React.ReactNode }) {
  return <span className={styles.meta}>{children}</span>;
}
