import { AppChildren } from "@/components/app-children";
import { TimeChart } from "@/components/time-chart";
import { EmptyState } from "@/components/ui/message";
import { Panel } from "@/components/ui/panel";
import { TableScroll } from "@/components/ui/table";
import type { Series } from "@/lib/apps/detail";
import type { Range } from "@/lib/apps/range";
import type { Usage, UsageApp } from "@/lib/apps/usage";
import type { AppWrites } from "@/lib/apps/writes";
import styles from "./app-dashboard.module.css";

/** Active accounts and followers over time, beside what the app writes. */
export function AppDashboard({
  usage,
  app,
  range,
  writes,
  followers,
}: {
  usage: Usage;
  app: UsageApp;
  range: Range;
  /** Over `range`; undefined without any. */
  writes: AppWrites | undefined;
  followers: Series | null;
}) {
  const children = writes?.children ?? [];
  const days = usage.days.slice(-range);

  return (
    <div className={styles.grid}>
      <div className={styles.charts}>
        <Panel title="daily active accounts">
          <TimeChart days={days} values={app.daily.slice(-range)} label="active accounts" />
        </Panel>
        {followers && (
          <Panel title={`followers of ${app.handle ? `@${app.handle}` : "its account"}`}>
            <TimeChart
              days={followers.days.slice(-range)}
              values={followers.values.slice(-range)}
              label="followers"
              zero={false}
            />
          </Panel>
        )}
      </div>
      <div className={styles.records}>
        <Panel title="records written">
          {writes && children.length > 0 ? (
            <TableScroll className={styles.table}>
              <AppChildren app={writes} range={range} />
            </TableScroll>
          ) : (
            <EmptyState>No records in the last {range} days.</EmptyState>
          )}
        </Panel>
        {writes && children.length > 0 && (
          <Panel title="daily writes">
            <TimeChart days={days} values={writes.daily} label="writes" />
          </Panel>
        )}
      </div>
    </div>
  );
}
