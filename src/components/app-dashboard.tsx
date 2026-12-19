import { RecentRecords } from "@/components/recent-records";
import { TimeChart } from "@/components/time-chart";
import { SectionTitle } from "@/components/ui/section-title";
import { UsageChange } from "@/components/usage-change";
import type { Series } from "@/lib/apps/detail";
import { formatCount, formatDelta } from "@/lib/apps/format";
import { activeLabel, DEFAULT_RANGE, type Range } from "@/lib/apps/range";
import { getRecentRecords } from "@/lib/apps/records";
import { rangeActive, ranked, type Usage, type UsageApp } from "@/lib/apps/usage";
import styles from "./app-dashboard.module.css";

function Followers({ handle, followers }: { handle: string | null; followers: Series }) {
  const latest = followers.values.at(-1) as number;
  const before = followers.values.at(-1 - DEFAULT_RANGE);

  return (
    <section className={styles.chart}>
      <SectionTitle>followers of {handle ? `@${handle}` : "its account"}</SectionTitle>
      <p className={styles.stats}>
        <strong>{formatCount(latest)}</strong>
        {before !== undefined && ` · ${formatDelta(latest - before)} in ${DEFAULT_RANGE}d`}
      </p>
      <TimeChart days={followers.days} values={followers.values} label="followers" zero={false} />
    </section>
  );
}

const WEEK: Range = 7;

/** Active accounts, followers of the app's account, latest records. */
export async function AppDashboard({
  usage,
  app,
  followers,
}: {
  usage: Usage;
  app: UsageApp;
  followers: Series | null;
}) {
  const records = await getRecentRecords(app.namespaces);
  const rank = ranked(usage, DEFAULT_RANGE).indexOf(app) + 1;

  return (
    <>
      <div className={styles.charts}>
        <section className={styles.chart}>
          <SectionTitle>active accounts</SectionTitle>
          <p className={styles.stats}>
            <strong>{formatCount(rangeActive(app, WEEK))}</strong> {activeLabel(WEEK)} ·{" "}
            <strong>{formatCount(rangeActive(app, DEFAULT_RANGE))}</strong>{" "}
            {activeLabel(DEFAULT_RANGE)} <UsageChange app={app} range={DEFAULT_RANGE} /> · #{rank}{" "}
            of {usage.apps.length}
          </p>
          <TimeChart days={usage.days} values={app.daily} label="active accounts" />
        </section>
        {followers && <Followers handle={app.handle} followers={followers} />}
      </div>

      <SectionTitle count={records.length}>recent records</SectionTitle>
      <RecentRecords records={records} />
    </>
  );
}
