import { UsageChange } from "@/components/usage-change";
import type { Series } from "@/lib/apps/detail";
import { formatCount, formatDelta, formatRate } from "@/lib/apps/format";
import { activeLabel, RANGES, type Range } from "@/lib/apps/range";
import { rangeActive, ranked, type Usage, type UsageApp } from "@/lib/apps/usage";
import { type AppWrites, perAccount, writesOf } from "@/lib/apps/writes";
import styles from "./app-stats.module.css";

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

function Followers({ followers, range }: { followers: Series; range: Range }) {
  const latest = followers.values.at(-1) as number;
  const before = followers.values.at(-1 - range);

  return (
    <Stat label="followers" value={formatCount(latest)}>
      {before !== undefined && formatDelta(latest - before)}
    </Stat>
  );
}

/** The app's current numbers in one strip; rank, rates and changes are over `range`. */
export function AppStats({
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
  const rank = ranked(usage, range).indexOf(app) + 1;

  return (
    <dl className={styles.stats}>
      <Stat label="rank" value={`#${rank}`}>
        of {usage.apps.length}
      </Stat>
      {RANGES.map((r) => (
        <Stat key={r} label={activeLabel(r)} value={formatCount(rangeActive(app, r))}>
          {r === range && <UsageChange app={app} range={r} />}
        </Stat>
      ))}
      {writes && (
        <>
          <Stat label="writes/day" value={formatRate(writesOf(writes) / range)} />
          <Stat label="per acc" value={formatRate(perAccount(writes))} />
        </>
      )}
      {followers && <Followers followers={followers} range={range} />}
    </dl>
  );
}
