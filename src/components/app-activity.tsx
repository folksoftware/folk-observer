import Link from "next/link";
import { AppCell, afterIcon, NamespaceCell } from "@/components/app-cell";
import { AppChildren } from "@/components/app-children";
import { AppsTablePage } from "@/components/apps-table-page";
import { MIX_LABEL } from "@/components/mix-bar";
import { Sparkline } from "@/components/sparkline";
import { cell, Table, TableHead, TableRows, tableRow } from "@/components/ui/table";
import { TextLink } from "@/components/ui/text-link";
import { isoDay } from "@/lib/apps/days";
import { formatRate } from "@/lib/apps/format";
import { activityHref, appHref, onPage, pagesFor, type Range, type Sort } from "@/lib/apps/range";
import { type AppWrites, perAccount, writesOf } from "@/lib/apps/writes";
import { ACTIVITY_DESCRIPTION, ACTIVITY_TITLE } from "@/lib/seo";
import styles from "./app-activity.module.css";

/** A number cell; the sorted column's values stand out. */
const numCell = (sort: Sort, by: Sort) => (sort === by ? `${cell.num} ${cell.strong}` : cell.num);

/** A column label that sorts the table by it, from the first page. */
function SortLabel({
  range,
  sort,
  by,
  children,
}: {
  range: Range;
  sort: Sort;
  by: Sort;
  children: React.ReactNode;
}) {
  return (
    <Link href={activityHref(range, by)} aria-current={sort === by ? "page" : undefined}>
      {children}
    </Link>
  );
}

/** An expanded row: what the app writes, per child, and a link to its page. */
function Panel({ app, range }: { app: AppWrites; range: Range }) {
  return (
    <div className={`${afterIcon} ${styles.panel}`}>
      <AppChildren app={app} range={range} />
      <TextLink href={appHref(app)}>{app.name} page</TextLink>
    </div>
  );
}

/** One page of app writes over a range, sorted; each row opens the app's children. */
export function AppActivity({
  apps,
  days,
  range,
  sort,
  page,
}: {
  /** Every app with activity, sorted. */
  apps: AppWrites[];
  /** Unix seconds of the range's days. */
  days: number[];
  range: Range;
  sort: Sort;
  page: number;
}) {
  const { offset, items } = onPage(apps, page);

  return (
    <AppsTablePage
      table="records"
      title={ACTIVITY_TITLE}
      lede={ACTIVITY_DESCRIPTION}
      method={
        <>
          <li>writes = records created, updated or deleted under the app's namespaces.</li>
          <li>per acc = writes per daily active account. scrobblers and bots run high.</li>
          <li>{MIX_LABEL} = creates, updates, deletes.</li>
          <li>children = the next nsid level under a namespace; .* groups several collections.</li>
          <li>
            data: <TextLink href="https://ufos.microcosm.blue">ufos</TextLink>, utc days.
          </li>
        </>
      }
      range={range}
      rangeHref={(r) => activityHref(r, sort)}
      page={page}
      pages={pagesFor(apps.length)}
      pageHref={(p) => activityHref(range, sort, p)}
      through={isoDay(days.at(-1) ?? 0)}
    >
      <Table className={styles.table}>
        <TableHead>
          <span className={afterIcon}>app</span>
          <span className={cell.wide}>namespace</span>
          <span className={`${cell.num} ${cell.wide}`} title="daily active accounts, average">
            <SortLabel range={range} sort={sort} by="accounts">
              acc/day
            </SortLabel>
          </span>
          <span className={cell.num} title="records created, updated or deleted a day">
            <SortLabel range={range} sort={sort} by="writes">
              writes/day
            </SortLabel>
          </span>
          <span className={cell.num} title="writes per daily active account">
            <SortLabel range={range} sort={sort} by="intensity">
              per acc
            </SortLabel>
          </span>
          <span className={cell.wide} title={`daily writes, last ${range} days`}>
            trend
          </span>
        </TableHead>
        <TableRows start={offset + 1}>
          {items.map((app, i) => (
            <li key={app.uri}>
              <details>
                <summary className={tableRow}>
                  <AppCell app={app} rank={offset + i + 1} />
                  <NamespaceCell app={app} />
                  <span className={`${numCell(sort, "accounts")} ${cell.wide}`}>
                    {formatRate(app.accountDays / range)}
                  </span>
                  <span className={numCell(sort, "writes")}>
                    {formatRate(writesOf(app) / range)}
                  </span>
                  <span className={numCell(sort, "intensity")}>{formatRate(perAccount(app))}</span>
                  <Sparkline
                    className={`${cell.trend} ${cell.wide}`}
                    values={app.daily}
                    times={days}
                  />
                </summary>
                <Panel app={app} range={range} />
              </details>
            </li>
          ))}
        </TableRows>
      </Table>
    </AppsTablePage>
  );
}
