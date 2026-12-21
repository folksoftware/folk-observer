import { SegmentedNav } from "@/components/ui/segmented-nav";
import {
  type AppsTable,
  RANGES,
  type Range,
  rangeLabel,
  TABLES,
  tableHref,
} from "@/lib/apps/range";
import styles from "./table-nav.module.css";

type Tabs = { table: AppsTable; range: Range };

/** Which landing table, keeping the range. */
function TableTabs({ table, range, className }: Tabs & { className: string }) {
  return (
    <SegmentedNav
      label="table"
      className={className}
      links={TABLES.map((t) => ({ href: tableHref(t, range), label: t, current: t === table }))}
    />
  );
}

/**
 * The landing tables' header switches: the table tabs, then the range. On
 * narrow screens the tabs move above the table (`TableTabsNarrow`), leaving
 * the range next to the wordmark.
 */
export function TableNav({
  table,
  range,
  rangeHref,
}: Tabs & {
  /** This table over another range. */
  rangeHref: (range: Range) => string;
}) {
  return (
    <>
      <TableTabs table={table} range={range} className={styles.wide} />
      <SegmentedNav
        label="time range"
        neutral
        links={RANGES.map((r) => ({
          href: rangeHref(r),
          label: rangeLabel(r),
          current: r === range,
        }))}
      />
    </>
  );
}

/** The table tabs above the table, on narrow screens only. */
export const TableTabsNarrow = (tabs: Tabs) => <TableTabs {...tabs} className={styles.narrow} />;
