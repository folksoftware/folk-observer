import Link from "next/link";
import { AppCell, afterIcon, NamespaceCell } from "@/components/app-cell";
import { AppsTablePage } from "@/components/apps-table-page";
import { Sparkline } from "@/components/sparkline";
import { cell, Table, TableHead, TableRows, tableRow } from "@/components/ui/table";
import { TextLink } from "@/components/ui/text-link";
import { UsageChange } from "@/components/usage-change";
import { formatCount, formatRate } from "@/lib/apps/format";
import { activeLabel, appHref, appsHref, onPage, type Range, rangeLabel } from "@/lib/apps/range";
import {
  activeDays,
  lastDay,
  pageCount,
  rangeActive,
  ranked,
  type Usage,
  type UsageApp,
} from "@/lib/apps/usage";
import { APPS_TITLE } from "@/lib/seo";
import styles from "./apps-ranking.module.css";

function ActiveDays({ app, range }: { app: UsageApp; range: Range }) {
  const days = activeDays(app, range);

  return (
    <span className={`${cell.num} ${cell.wide}`}>{days === null ? "-" : formatRate(days)}</span>
  );
}

/** One page of the /apps ranking for one time range. */
export function AppsRanking({ usage, range, page }: { usage: Usage; range: Range; page: number }) {
  const { offset, items: apps } = onPage(ranked(usage, range), page);
  const times = usage.days.slice(-range);

  return (
    <AppsTablePage
      table="accounts"
      title={APPS_TITLE}
      lede="Active accounts of every Atmosphere app, from the records it writes."
      method={
        <>
          <li>active = wrote records under its namespace.</li>
          <li>
            {activeLabel(range)} = accounts active in the last {range} days, each counted once. % =
            vs the {rangeLabel(range)} before.
          </li>
          <li>days/acc = days an active account wrote on, average. near 1 = most came once.</li>
          <li>trend = daily active accounts.</li>
          <li>not counted: bluesky clients, {"read\u2011only"} apps.</li>
          <li>
            data: <TextLink href="https://atstore.fyi">at-store</TextLink>,{" "}
            <TextLink href="https://ufos.microcosm.blue">ufos</TextLink>, utc days.
          </li>
        </>
      }
      range={range}
      rangeHref={appsHref}
      page={page}
      pages={pageCount(usage)}
      pageHref={(p) => appsHref(range, p)}
      through={lastDay(usage)}
    >
      <Table className={styles.table}>
        <TableHead>
          <span className={afterIcon}>app</span>
          <span className={cell.wide}>namespace</span>
          <span className={cell.num} title={`distinct accounts active in the last ${range} days`}>
            {activeLabel(range)}
          </span>
          <span
            className={cell.num}
            title={`active accounts of the last ${range} days vs the ${range} before`}
          >
            {rangeLabel(range)} %
          </span>
          <span
            className={`${cell.num} ${cell.wide}`}
            title={`days an active account was active on, average, last ${range} days`}
          >
            days/acc
          </span>
          <span title={`daily active accounts, last ${range} days`}>{rangeLabel(range)} trend</span>
        </TableHead>
        <TableRows start={offset + 1}>
          {apps.map((app, i) => (
            <li key={app.uri}>
              <Link className={tableRow} href={appHref(app)}>
                <AppCell app={app} rank={offset + i + 1} />
                <NamespaceCell app={app} />
                <span className={`${cell.num} ${cell.strong}`}>
                  {formatCount(rangeActive(app, range))}
                </span>
                <span className={cell.num}>
                  <UsageChange app={app} range={range} />
                </span>
                <ActiveDays app={app} range={range} />
                <Sparkline className={cell.trend} values={app.daily.slice(-range)} times={times} />
              </Link>
            </li>
          ))}
        </TableRows>
      </Table>
    </AppsTablePage>
  );
}
