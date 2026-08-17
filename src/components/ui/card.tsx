import styles from "./card.module.css";

/**
 * A raised panel. `className` is merged rather than replaced so callers can
 * layer their own layout on top from their own module - the surface treatment
 * stays here, in one place.
 */
export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className ? `${styles.card} ${className}` : styles.card}>
      {children}
    </div>
  );
}
