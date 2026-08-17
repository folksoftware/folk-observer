import styles from "./page-shell.module.css";

/** The centred column every route renders into. */
export function PageShell({ children }: { children: React.ReactNode }) {
  return <main className={styles.page}>{children}</main>;
}
