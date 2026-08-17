import styles from "./section-title.module.css";

/** Section heading, with an optional count pushed to the right edge. */
export function SectionTitle({
  count,
  children,
}: {
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.sectionTitle}>
      <span>{children}</span>
      {count !== undefined && <span>{count}</span>}
    </div>
  );
}
