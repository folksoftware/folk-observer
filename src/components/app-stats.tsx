import { UsageChange } from "@/components/usage-change";
import type { Series } from "@/lib/apps/detail";
import { formatCount, formatDelta, formatRate } from "@/lib/apps/format";
import { activeLabel, DEFAULT_RANGE, type Range } from "@/lib/apps/range";
import { rangeActive, ranked, type Usage, type UsageApp } from "@/lib/apps/usage";
import { type AppWrites, perAccount, writesOf } from "@/lib/apps/writes";
import styles from "./app-stats.module.css";

const WEEK: Range = 7;

/** A labelled number; `children` is its faint note. */
function Stat({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={styles.stat}>
      <dt>{label}</dt>
      <dd>
        <strong>{value}</strong> {children}
      </dd>
    </div>
  );
}

function Followers({ followers }: { followers: Series }) {
  const latest = followers.values.at(-1) as number;
  const before = followers.values.at(-1 - DEFAULT_RANGE);

  return (
    <Stat label="followers" value={formatCount(latest)}>
      {before !== undefined && `${formatDelta(latest - before)} in ${DEFAULT_RANGE}d`}
    </Stat>
  );
}

/** The app's current numbers in one strip. */
export function AppStats({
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
  const rank = ranked(usage, DEFAULT_RANGE).indexOf(app) + 1;

  return (
    <dl className={styles.stats}>
      <Stat label="rank" value={`#${rank}`}>
        of {usage.apps.length}
      </Stat>
      <Stat label={activeLabel(WEEK)} value={formatCount(rangeActive(app, WEEK))} />
      <Stat label={activeLabel(DEFAULT_RANGE)} value={formatCount(rangeActive(app, DEFAULT_RANGE))}>
        <UsageChange app={app} range={DEFAULT_RANGE} />
      </Stat>
      {writes && (
        <>
          <Stat label="writes/day" value={formatRate(writesOf(writes) / DEFAULT_RANGE)} />
          <Stat label="per acc" value={formatRate(perAccount(writes))} />
        </>
      )}
      {followers && <Followers followers={followers} />}
    </dl>
  );
}
