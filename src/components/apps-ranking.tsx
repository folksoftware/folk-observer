import Link from "next/link";
import { AppIcon } from "@/components/app-icon";
import { HeaderLink } from "@/components/header-link";
import { SiteHeader } from "@/components/site-header";
import { Sparkline } from "@/components/sparkline";
import { PageShell } from "@/components/ui/page-shell";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { TextLink } from "@/components/ui/text-link";
import { formatAverage, UsageChange } from "@/components/usage-change";
import { isoDay } from "@/lib/apps/days";
import {
  appHref,
  appsHref,
  RANGES,
  type Range,
  rangeLabel,
} from "@/lib/apps/range";
import {
  APPS_PAGE_SIZE,
  pageCount,
  rangeAverage,
  ranked,
  type Usage,
} from "@/lib/apps/usage";
import { folkHref } from "@/lib/mode";
import { APPS_TITLE } from "@/lib/seo";
import styles from "./apps-ranking.module.css";

const INFO_ID = "apps-info";

/** The method, in a native popover: no client JS, closes on Esc or an outside click. */
function Info({ range, last }: { range: Range; last: string }) {
  return (
    <div id={INFO_ID} popover="auto" className={styles.popover}>
      <h2 className={styles.popTitle}>how it's counted</h2>
      <ul>
        <li>active = wrote a record under the app's namespace that day.</li>
        <li>
          namespace = the app's domain backwards,{" "}
          <span className={styles.nowrap}>
            <code>sprk.so</code> {"->"} <code>so.sprk</code>
          </span>
          . from its oauth scopes on{" "}
          <span className={styles.nowrap}>at-store</span>.
        </li>
        <li>
          daily = avg over the last {range} days. {rangeLabel(range)} % = that
          avg vs the {range} days before. {rangeLabel(range)} trend = each of
          the last {range} days.
        </li>
        <li>
          not counted: bluesky clients,{" "}
          <span className={styles.nowrap}>read-only</span> apps.
        </li>
        <li>
          data: <TextLink href="https://atstore.fyi">at-store</TextLink>,{" "}
          <TextLink href="https://ufos.microcosm.blue">ufos</TextLink>. days
          utc, last {last}.
        </li>
      </ul>
    </div>
  );
}

/** One page of the /apps ranking for one time range. */
export function AppsRanking({
  usage,
  range,
  page,
}: {
  usage: Usage;
  range: Range;
  page: number;
}) {
  const offset = (page - 1) * APPS_PAGE_SIZE;
  const apps = ranked(usage, range).slice(offset, offset + APPS_PAGE_SIZE);
  const times = usage.days.slice(-range);
  const last = isoDay(usage.days.at(-1) ?? 0);
  const pages = pageCount(usage);

  return (
    <PageShell wide>
      <SiteHeader
        homeHref="/"
        lede={
          <>
            Daily active accounts of every Atmosphere app, from the records it
            writes.{" "}
            <button
              type="button"
              className={styles.how}
              popoverTarget={INFO_ID}
            >
              how it's counted
            </button>
          </>
        }
      >
        <HeaderLink href={folkHref("nerd")}>folk</HeaderLink>
        <SegmentedNav
          label="time range"
          links={RANGES.map((r) => ({
            href: appsHref(r),
            label: rangeLabel(r),
            current: r === range,
          }))}
        />
      </SiteHeader>
      <Info range={range} last={last} />

      <h1 className={styles.srOnly}>{APPS_TITLE}</h1>
      <div className={styles.doc}>
        <div className={`${styles.grid} ${styles.columns}`} aria-hidden="true">
          <span className={styles.app}>app</span>
          <span className={styles.ns}>namespace</span>
          <span
            className={styles.value}
            title={`average daily active accounts over the last ${range} days`}
          >
            daily
          </span>
          <span
            className={styles.change}
            title={`daily average of the last ${range} days vs the ${range} before`}
          >
            {rangeLabel(range)} %
          </span>
          <span
            className={styles.trend}
            title={`daily active accounts, last ${range} days`}
          >
            {rangeLabel(range)} trend
          </span>
        </div>
        <ol className={styles.rows} start={offset + 1}>
          {apps.map((app, i) => (
            <li key={app.namespaces.join()}>
              <Link className={styles.grid} href={appHref(app)}>
                <span className={styles.app}>
                  <AppIcon url={app.icon} size={20} rank={offset + i + 1} />
                  <span className={styles.name}>{app.name}</span>
                </span>
                <span className={styles.ns}>{app.namespaces.join(" · ")}</span>
                <span className={styles.value}>
                  {formatAverage(rangeAverage(app, range))}
                </span>
                <span className={styles.change}>
                  <UsageChange app={app} range={range} />
                </span>
                <Sparkline
                  className={styles.trend}
                  values={app.daily.slice(-range)}
                  times={times}
                />
              </Link>
            </li>
          ))}
        </ol>
      </div>
      <div className={styles.foot}>
        {pages > 1 && (
          <SegmentedNav
            label="pages"
            links={Array.from({ length: pages }, (_, i) => ({
              href: appsHref(range, i + 1),
              label: String(i + 1),
              current: i + 1 === page,
            }))}
          />
        )}
        <span className={styles.through}>data to {last}</span>
      </div>
    </PageShell>
  );
}
