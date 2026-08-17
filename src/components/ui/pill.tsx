import styles from "./pill.module.css";

/**
 * Small inline status marker - "verified", "published", "frozen". Deliberately
 * not called Badge: a FOLK badge is a record type (see lib/badge), and reusing
 * the word for a generic pill would blur the two.
 */
export function Pill({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "ok";
  children: React.ReactNode;
}) {
  return (
    <span
      className={tone === "ok" ? `${styles.pill} ${styles.ok}` : styles.pill}
    >
      {children}
    </span>
  );
}
