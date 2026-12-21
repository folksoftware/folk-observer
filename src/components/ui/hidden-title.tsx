import styles from "./hidden-title.module.css";

/** The page's h1 for screen readers and search only, when the lede says it visibly. */
export function HiddenTitle({ children }: { children: React.ReactNode }) {
  return <h1 className={styles.title}>{children}</h1>;
}
