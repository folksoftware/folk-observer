/**
 * The /apps ranking: active accounts of every at-store app that writes
 * records under a namespace of its own. `collectApps` stores raw counts once a
 * day; this aggregates them on read, behind the Next data cache.
 */
import { unstable_cache } from "next/cache";
import { sql } from "@/lib/db";
import type { Listing } from "./atstore";
import { daysEnding, isoDay, unixDay, WINDOW_DAYS } from "./days";
import {
  DEFAULT_RANKING_SORT,
  LONGEST_RANGE,
  pagesFor,
  RANGES,
  type Range,
  type RankingSort,
} from "./range";

/** Distinct active accounts over a range, and over the range before it. */
export type Active = { current: number; previous: number };

export type UsageApp = Pick<Listing, "uri" | "name" | "type" | "url" | "handle" | "icon"> & {
  namespaces: string[];
  /** Daily active accounts, aligned with `Usage.days`. */
  daily: number[];
  /** Per range (7, 30, 90): WAU, MAU and 90-day actives, ending with the last day. */
  active: Record<Range, Active>;
};

export type Usage = {
  /** Unix seconds, 00:00 UTC, oldest first. */
  days: number[];
  apps: UsageApp[];
};

/** Revalidated by the collector after each run. */
export const USAGE_TAG = "apps-usage";

// A namespace without rows yields null arrays and objects, a missing window a null value.
const complete = (app: UsageApp) =>
  app.daily?.length === WINDOW_DAYS &&
  RANGES.every(
    (r) => Number.isInteger(app.active?.[r]?.current) && Number.isInteger(app.active[r].previous),
  );

export const getUsage = unstable_cache(
  async (): Promise<Usage> => {
    // The latest day every registered namespace has windows for. The collector
    // stores a day's windows after its daily counts, all of a namespace's in
    // one insert, so a run that dies midway leaves some namespaces behind but
    // none half-done.
    const [{ through } = { through: null }] = await sql<{ through: string | null }[]>`
      select min(last)::text as through from (
        select max(day) as last from observer.namespace_window
        where namespace in (select unnest(namespaces) from observer.app)
        group by namespace
      ) per_namespace
    `;

    if (!through) {
      throw new Error("no apps data: run the collector");
    }

    // UFOs cannot merge accounts across prefixes, so an app with several
    // namespaces counts its busiest one, each day and each window.
    const apps = await sql<UsageApp[]>`
      select app.uri, app.name, app.type, app.url, app.handle, app.icon,
        app.namespaces, busiest.daily, windows.active
      from observer.app, lateral (
        select array_agg(accounts order by day) as daily from (
          select day, max(accounts) as accounts
          from observer.namespace_activity
          where namespace = any(app.namespaces)
            and day > ${through}::date - ${WINDOW_DAYS}::int
            and day <= ${through}::date
          group by day
        ) per_day
      ) busiest, lateral (
        select jsonb_object_agg(
          days, jsonb_build_object('current', current, 'previous', previous)
        ) as active
        from (
          select days,
            max(accounts) filter (where day = ${through}::date) as current,
            max(accounts) filter (where day = ${through}::date - days) as previous
          from observer.namespace_window
          where namespace = any(app.namespaces)
            and days = any(${[...RANGES]}::int[])
            and (day = ${through}::date or day = ${through}::date - days)
          group by days
        ) per_range
      ) windows
      order by app.name
    `;
    const gap = apps.find((app) => !complete(app));

    if (gap) {
      throw new Error(`missing data for ${gap.namespaces.join()}`);
    }

    return { days: daysEnding(unixDay(through), WINDOW_DAYS), apps };
  },
  [USAGE_TAG],
  { tags: [USAGE_TAG] },
);

/** The snapshot's last day, `YYYY-MM-DD`. */
export const lastDay = (usage: Usage) => isoDay(usage.days.at(-1) as number);

export const pageCount = (usage: Usage) => pagesFor(usage.apps.length);

/** Distinct accounts active in the last `range` days. */
export const rangeActive = (app: UsageApp, range: Range) => app.active[range].current;

/** That against the `range` days before; null when those had none. */
export function rangeChange(app: UsageApp, range: Range): number | null {
  const { current, previous } = app.active[range];

  return previous > 0 ? current / previous - 1 : null;
}

/**
 * Days of the range an active account was active on, on average: near 1 is
 * one-time visits. Null without active accounts.
 */
export function activeDays(app: UsageApp, range: Range): number | null {
  const accounts = rangeActive(app, range);
  const accountDays = app.daily.slice(-range).reduce((sum, n) => sum + n, 0);

  return accounts > 0 ? accountDays / accounts : null;
}

/** Ratios of fewer accounts than this are noise (1 to 4 is +300%): sorting by one puts them last. */
export const RATIO_MIN_ACCOUNTS = 20;

const RATIOS: Record<
  Exclude<RankingSort, "accounts">,
  (app: UsageApp, range: Range) => number | null
> = { change: rangeChange, days: activeDays };

/** Sort keys of an app, each descending; the last ones break ties. */
function sortKeys(app: UsageApp, range: Range, sort: RankingSort): number[] {
  const accounts = [rangeActive(app, range), rangeActive(app, LONGEST_RANGE)];

  if (sort === "accounts") {
    return accounts;
  }

  const enough = rangeActive(app, range) >= RATIO_MIN_ACCOUNTS ? 1 : 0;

  // Below any ratio: a change is at least -1.
  return [enough, RATIOS[sort](app, range) ?? -2, ...accounts];
}

/** Apps by `sort` over `range`; ties by accounts, then name. */
export function ranked(usage: Usage, range: Range, sort = DEFAULT_RANKING_SORT): UsageApp[] {
  const keys = new Map(usage.apps.map((app) => [app, sortKeys(app, range, sort)]));

  return usage.apps.toSorted((a, b) => {
    const other = keys.get(b) as number[];
    const difference = (keys.get(a) as number[]).map((key, i) => (other[i] as number) - key);

    return difference.find((d) => d !== 0) ?? a.name.localeCompare(b.name);
  });
}
