import Link from "next/link";
import { AppIcon } from "@/components/app-icon";
import { SiteHeader } from "@/components/site-header";
import { Sparkline } from "@/components/sparkline";
import { PageShell } from "@/components/ui/page-shell";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { TextLink } from "@/components/ui/text-link";
import { UsageChange } from "@/components/usage-change";
import { isoDay } from "@/lib/apps/days";
import { formatCount } from "@/lib/apps/format";
import { activeLabel, appHref, appsHref, RANGES, type Range, rangeLabel } from "@/lib/apps/range";
import { APPS_PAGE_SIZE, pageCount, rangeActive, ranked, type Usage } from "@/lib/apps/usage";
import { APPS_TITLE } from "@/lib/seo";
import styles from "./apps-ranking.module.css";

const INFO_ID = "apps-info";

/** The method, in a native popover: no client JS, closes on Esc or an outside click. */
function Info({ range }: { range: Range }) {
  return (
    <div id={INFO_ID} popover="auto" className={styles.popover}>
      <h2 className={styles.popTitle}>how it's counted</h2>
      <ul>
        <li>active = wrote records under its namespace.</li>
        <li>
          {activeLabel(range)} = accounts active in the last {range} days, each counted once. % = vs
          the {rangeLabel(range)} before.
        </li>
        <li>trend = daily active accounts.</li>
        <li>
          not counted: bluesky clients, <span className={styles.nowrap}>read-only</span> apps.
        </li>
        <li>
          data: <TextLink href="https://atstore.fyi">at-store</TextLink>,{" "}
          <TextLink href="https://ufos.microcosm.blue">ufos</TextLink>, utc days.
        </li>
      </ul>
    </div>
  );
}

/** One page of the /apps ranking for one time range. */
export function AppsRanking({ usage, range, page }: { usage: Usage; range: Range; page: number }) {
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
            Active accounts of every Atmosphere app, from the records it writes.{" "}
            <button type="button" className={styles.how} popoverTarget={INFO_ID}>
              how it's counted
            </button>
          </>
        }
      >
        <SegmentedNav
          label="time range"
          neutral
          links={RANGES.map((r) => ({
            href: appsHref(r),
            label: rangeLabel(r),
            current: r === range,
          }))}
        />
      </SiteHeader>
      <Info range={range} />

      <h1 className={styles.srOnly}>{APPS_TITLE}</h1>
      <div className={styles.doc}>
        <div className={`${styles.grid} ${styles.columns}`} aria-hidden="true">
          <span className={styles.app}>app</span>
          <span className={styles.ns}>namespace</span>
          <span
            className={styles.value}
            title={`distinct accounts active in the last ${range} days`}
          >
            {activeLabel(range)}
          </span>
          <span
            className={styles.change}
            title={`active accounts of the last ${range} days vs the ${range} before`}
          >
            {rangeLabel(range)} %
          </span>
          <span className={styles.trend} title={`daily active accounts, last ${range} days`}>
            {rangeLabel(range)} trend
          </span>
        </div>
        <ol className={styles.rows} start={offset + 1}>
          {apps.map((app, i) => (
            <li key={app.uri}>
              <Link className={styles.grid} href={appHref(app)}>
                <span className={styles.app}>
                  <AppIcon url={app.icon} size={20} rank={offset + i + 1} />
                  <span className={styles.name}>{app.name}</span>
                </span>
                <span className={styles.ns}>
                  {app.namespaces[0]}
                  {app.namespaces.length > 1 && (
                    <span className={styles.nsMore}> · {app.namespaces.slice(1).join(" · ")}</span>
                  )}
                </span>
                <span className={styles.value}>{formatCount(rangeActive(app, range))}</span>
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
            neutral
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
