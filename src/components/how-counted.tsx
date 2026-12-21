import styles from "./how-counted.module.css";

/** Opens the `HowCounted` popover with the same `id`; set like a TextLink on its own line, under a lede. */
export function HowCountedButton({ id }: { id: string }) {
  return (
    <button type="button" className={styles.trigger} popoverTarget={id}>
      how it's counted
    </button>
  );
}

/**
 * A page's method as list items, in a native popover: no client JS, closes on
 * Esc or an outside click.
 */
export function HowCounted({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div id={id} popover="auto" className={styles.popover}>
      <h2 className={styles.title}>how it's counted</h2>
      <ul>{children}</ul>
    </div>
  );
}
