import styles from "./message.module.css";

/** A failed lookup, rendered in place of the content it would have shown. */
export function ErrorMessage({ children }: { children: React.ReactNode }) {
  return <p className={styles.error}>{children}</p>;
}

/** A successful lookup that found nothing. */
export function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className={styles.empty}>{children}</p>;
}
