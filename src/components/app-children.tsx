import { MixBar, MixLabel } from "@/components/mix-bar";
import { cell, Table, TableHead, tableRow } from "@/components/ui/table";
import { formatRate } from "@/lib/apps/format";
import type { Range } from "@/lib/apps/range";
import { type AppWrites, childLabel, writesOf } from "@/lib/apps/writes";
import styles from "./app-children.module.css";

/** What an app writes, per child, busiest first. */
export function AppChildren({ app, range }: { app: AppWrites; range: Range }) {
  return (
    <Table className={styles.table} compact>
      <TableHead>
        <span>child</span>
        <span className={cell.num}>acc/day</span>
        <span className={cell.num}>writes/day</span>
        <span className={`${cell.num} ${cell.wide}`}>per acc</span>
        <MixLabel />
      </TableHead>
      {app.children.map((child) => (
        <div key={child.child} className={tableRow}>
          <span className={cell.text}>
            {childLabel(app, child.child)}
            {!child.collection && ".*"}
          </span>
          <span className={cell.num}>{formatRate(child.accountDays / range)}</span>
          <span className={cell.num}>{formatRate(writesOf(child) / range)}</span>
          <span className={`${cell.num} ${cell.wide}`}>
            {formatRate(writesOf(child) / child.accountDays)}
          </span>
          <span className={cell.wide}>
            <MixBar mix={child} />
          </span>
        </div>
      ))}
    </Table>
  );
}
