import { Card } from "./card";
import styles from "./panel.module.css";

/** A titled card, one tile of a dashboard grid. */
export function Panel({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className={styles.panel}>
      <h2 className={styles.title}>{title}</h2>
      {children}
    </Card>
  );
}
