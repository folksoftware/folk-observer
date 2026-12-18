import styles from "./section-title.module.css";

/**
 * Section heading, with an optional count pushed to the right edge. `as`
 * makes the label the page's heading where no other element is.
 */
export function SectionTitle({
  count,
  as: Label = "span",
  children,
}: {
  count?: number;
  as?: "span" | "h1";
  children: React.ReactNode;
}) {
  return (
    <div className={styles.sectionTitle}>
      <Label className={styles.label}>{children}</Label>
      {count !== undefined && <span>{count}</span>}
    </div>
  );
}
