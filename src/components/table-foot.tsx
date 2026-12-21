import { SegmentedNav } from "@/components/ui/segmented-nav";
import styles from "./table-foot.module.css";

/** Below an app table: its pages, then the last day of data at the right. */
export function TableFoot({
  page,
  pages,
  href,
  through,
}: {
  page: number;
  pages: number;
  href: (page: number) => string;
  /** `YYYY-MM-DD`. */
  through: string;
}) {
  return (
    <div className={styles.foot}>
      {pages > 1 && (
        <SegmentedNav
          label="pages"
          neutral
          links={Array.from({ length: pages }, (_, i) => ({
            href: href(i + 1),
            label: String(i + 1),
            current: i + 1 === page,
          }))}
        />
      )}
      <span className={styles.through}>data to {through}</span>
    </div>
  );
}
