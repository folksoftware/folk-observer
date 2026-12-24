import Link from "next/link";
import { AppCell, afterIcon, NamespaceCell } from "@/components/app-cell";
import { AppsTablePage } from "@/components/apps-table-page";
import { Sparkline } from "@/components/sparkline";
import {
  cell,
  numCell,
  SortLabel,
  Table,
  TableHead,
  TableRows,
  tableRow,
} from "@/components/ui/table";
import { TextLink } from "@/components/ui/text-link";
import { UsageChange } from "@/components/usage-change";
import { formatCount, formatRate } from "@/lib/apps/format";
import { rankingTitle } from "@/lib/apps/metadata";
import {
  type AppsPage,
  activeLabel,
  appHref,
  appsHref,
  onPage,
  rangeLabel,
} from "@/lib/apps/range";
import {
  activeDays,
  lastDay,
  pageCount,
  RATIO_MIN_ACCOUNTS,
  rangeActive,
  ranked,
  type Usage,
} from "@/lib/apps/usage";
import styles from "./apps-ranking.module.css";

/** An app's `activeDays`, "-" without active accounts. */
const formatDays = (days: number | null) => (days === null ? "-" : formatRate(days));

/** One page of the /apps ranking for one sort and time range. */
export function AppsRanking({ usage, range, sort, page }: AppsPage & { usage: Usage }) {
  const { offset, items: apps } = onPage(ranked(usage, range, sort), page);
  const times = usage.days.slice(-range);
  // Narrow screens have room for one of the two: the change, unless sorted by the other.
  const byDays = sort === "days";
  const changeCell = byDays ? cell.wide : "";
  const daysCell = byDays ? "" : cell.wide;

  return (
    <AppsTablePage
      table="accounts"
      title={rankingTitle({ range, sort, page })}
      lede="Active accounts of every Atmosphere app, from the records it writes."
      method={
        <>
          <li>active = wrote records under its namespace.</li>
          <li>tangled: repositories are accounts too, so they count.</li>
          <li>
            {activeLabel(range)} = accounts active in the last {range} days, each counted once. % =
            vs the {rangeLabel(range)} before.
          </li>
          <li>days/acc = days an active account wrote on, average. near 1 = most came once.</li>
          <li>
            sorted by % or days/acc, apps under {RATIO_MIN_ACCOUNTS} {activeLabel(range)} come last.
          </li>
          <li>trend = daily active accounts.</li>
          <li>not counted: bluesky clients, {"read\u2011only"} apps.</li>
          <li>
            data: <TextLink href="https://atstore.fyi">at-store</TextLink>,{" "}
            <TextLink href="https://ufos.microcosm.blue">ufos</TextLink>, utc days.
          </li>
        </>
      }
      range={range}
      rangeHref={(r) => appsHref(r, sort)}
      page={page}
      pages={pageCount(usage)}
      pageHref={(p) => appsHref(range, sort, p)}
      through={lastDay(usage)}
    >
      <Table className={byDays ? `${styles.table} ${styles.byDays}` : styles.table}>
        <TableHead>
          <span className={afterIcon}>app</span>
          <span className={cell.wide}>namespace</span>
          <span className={cell.num} title={`distinct accounts active in the last ${range} days`}>
            <SortLabel href={appsHref(range)} current={sort === "accounts"}>
              {activeLabel(range)}
            </SortLabel>
          </span>
          <span
            className={`${cell.num} ${changeCell}`}
            title={`active accounts of the last ${range} days vs the ${range} before`}
          >
            <SortLabel href={appsHref(range, "change")} current={sort === "change"}>
              {rangeLabel(range)} %
            </SortLabel>
          </span>
          <span
            className={`${cell.num} ${daysCell}`}
            title={`days an active account was active on, average, last ${range} days`}
          >
            <SortLabel href={appsHref(range, "days")} current={sort === "days"}>
              days/acc
            </SortLabel>
          </span>
          <span title={`daily active accounts, last ${range} days`}>{rangeLabel(range)} trend</span>
        </TableHead>
        <TableRows start={offset + 1}>
          {apps.map((app, i) => (
            <li key={app.uri}>
              <Link className={tableRow} href={appHref(app)}>
                <AppCell app={app} rank={offset + i + 1} />
                <NamespaceCell app={app} />
                <span className={numCell(sort === "accounts")}>
                  {formatCount(rangeActive(app, range))}
                </span>
                <span className={`${cell.num} ${changeCell}`}>
                  <UsageChange app={app} range={range} />
                </span>
                <span className={`${numCell(sort === "days")} ${daysCell}`}>
                  {formatDays(activeDays(app, range))}
                </span>
                <Sparkline className={cell.trend} values={app.daily.slice(-range)} times={times} />
              </Link>
            </li>
          ))}
        </TableRows>
      </Table>
    </AppsTablePage>
  );
}
