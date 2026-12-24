import { AppChildren } from "@/components/app-children";
import { TimeChart } from "@/components/time-chart";
import { EmptyState } from "@/components/ui/message";
import { Panel } from "@/components/ui/panel";
import { TableScroll } from "@/components/ui/table";
import type { Series } from "@/lib/apps/detail";
import { DEFAULT_RANGE } from "@/lib/apps/range";
import type { Usage, UsageApp } from "@/lib/apps/usage";
import type { AppWrites } from "@/lib/apps/writes";
import styles from "./app-dashboard.module.css";

/** Active accounts and followers over time, beside what the app writes. */
export function AppDashboard({
  usage,
  app,
  writes,
  followers,
}: {
  usage: Usage;
  app: UsageApp;
  /** Over the default range; undefined without any. */
  writes: AppWrites | undefined;
  followers: Series | null;
}) {
  const children = writes?.children ?? [];

  return (
    <div className={styles.grid}>
      <div className={styles.charts}>
        <Panel title="daily active accounts">
          <TimeChart days={usage.days} values={app.daily} label="active accounts" />
        </Panel>
        {followers && (
          <Panel title={`followers of ${app.handle ? `@${app.handle}` : "its account"}`}>
            <TimeChart
              days={followers.days}
              values={followers.values}
              label="followers"
              zero={false}
            />
          </Panel>
        )}
      </div>
      <div className={styles.records}>
        <Panel title={`records written, last ${DEFAULT_RANGE} days`}>
          {writes && children.length > 0 ? (
            <TableScroll className={styles.table}>
              <AppChildren app={writes} range={DEFAULT_RANGE} />
            </TableScroll>
          ) : (
            <EmptyState>No records in the last {DEFAULT_RANGE} days.</EmptyState>
          )}
        </Panel>
        {writes && children.length > 0 && (
          <Panel title={`daily writes, last ${DEFAULT_RANGE} days`}>
            <TimeChart
              days={usage.days.slice(-DEFAULT_RANGE)}
              values={writes.daily}
              label="writes"
            />
          </Panel>
        )}
      </div>
    </div>
  );
}
