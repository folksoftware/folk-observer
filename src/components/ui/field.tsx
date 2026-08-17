import styles from "./field.module.css";

/** Definition list of `Field` rows. */
export function Fields({ children }: { children: React.ReactNode }) {
  return <dl className={styles.fields}>{children}</dl>;
}

/** One label/value pair inside a `Fields` list. */
export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.field}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
