import styles from "./page-shell.module.css";

/**
 * The centred column every route renders into. `wide` is for tables that need
 * the room, like the /apps ranking.
 */
export function PageShell({
  wide = false,
  children,
}: {
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <main className={wide ? `${styles.page} ${styles.wide}` : styles.page}>
      {children}
    </main>
  );
}
