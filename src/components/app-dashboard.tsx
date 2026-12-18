import { RecentRecords } from "@/components/recent-records";
import { TimeChart } from "@/components/time-chart";
import { SectionTitle } from "@/components/ui/section-title";
import { formatAverage, UsageChange } from "@/components/usage-change";
import type { AppDetail } from "@/lib/apps/detail";
import { DEFAULT_RANGE } from "@/lib/apps/range";
import { getRecentRecords } from "@/lib/apps/records";
import {
  rangeAverage,
  ranked,
  type Usage,
  type UsageApp,
} from "@/lib/apps/usage";
import styles from "./app-dashboard.module.css";

const whole = new Intl.NumberFormat("en-US");
const signed = new Intl.NumberFormat("en-US", { signDisplay: "exceptZero" });

/** Daily active accounts, followers of the app's account, latest records. */
export async function AppDashboard({
  usage,
  app,
  detail,
}: {
  usage: Usage;
  app: UsageApp;
  detail: AppDetail;
}) {
  const records = await getRecentRecords(app.namespaces);
  const rank = ranked(usage, DEFAULT_RANGE).indexOf(app) + 1;
  const followers = detail.followers;
  const latest = followers?.values.at(-1) ?? 0;
  const monthAgo = followers?.values.at(-1 - DEFAULT_RANGE);

  return (
    <>
      <div className={styles.charts}>
        <section className={styles.chart}>
          <SectionTitle>daily active accounts</SectionTitle>
          <p className={styles.stats}>
            <strong>{formatAverage(rangeAverage(app, DEFAULT_RANGE))}</strong> a
            day over {DEFAULT_RANGE}d ·{" "}
            <UsageChange app={app} range={DEFAULT_RANGE} /> · #{rank} of{" "}
            {usage.apps.length}
          </p>
          <TimeChart
            days={usage.days}
            values={app.daily}
            label="active accounts"
          />
        </section>

        {followers && (
          <section className={styles.chart}>
            <SectionTitle>
              followers of {app.handle ? `@${app.handle}` : "its account"}
            </SectionTitle>
            <p className={styles.stats}>
              <strong>{whole.format(latest)}</strong>
              {monthAgo !== undefined &&
                ` · ${signed.format(latest - monthAgo)} in ${DEFAULT_RANGE}d`}
            </p>
            <TimeChart
              days={followers.days}
              values={followers.values}
              label="followers"
              zero={false}
            />
          </section>
        )}
      </div>

      <SectionTitle count={records.length}>recent records</SectionTitle>
      <RecentRecords records={records} />
    </>
  );
}
