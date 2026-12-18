/**
 * The /apps ranking: daily active accounts of every at-store app that writes
 * records under a namespace of its own. `collectApps` stores raw counts once a
 * day; this aggregates them on read, behind the Next data cache.
 */
import { unstable_cache } from "next/cache";
import { sql } from "@/lib/db";
import { daysEnding, unixDay, WINDOW_DAYS } from "./days";
import type { Range } from "./range";

export type UsageApp = {
  /** The at-store listing's AT URI. */
  uri: string;
  name: string;
  type: "app" | "game";
  url: string | null;
  /** The app's own atproto account, when at-store knows it. */
  handle: string | null;
  /** at-store's icon URL, full size. */
  icon: string | null;
  namespaces: string[];
  /** Daily active accounts, aligned with `Usage.days`. */
  daily: number[];
};

export type Usage = {
  /** Unix seconds, 00:00 UTC, oldest first. */
  days: number[];
  apps: UsageApp[];
};

/** Revalidated by the collector after each run. */
export const USAGE_TAG = "apps-usage";

export const getUsage = unstable_cache(
  async (): Promise<Usage> => {
    // The latest day every registered namespace has: a run that dies midway
    // leaves some namespaces a day ahead of others.
    const [{ through } = { through: null }] = await sql<
      { through: string | null }[]
    >`
      select min(last)::text as through from (
        select max(day) as last from observer.namespace_activity
        where namespace in (select unnest(namespaces) from observer.app)
        group by namespace
      ) per_namespace
    `;
    if (!through) throw new Error("no apps data: run the collector");

    // UFOs cannot merge accounts across prefixes, so an app with several
    // namespaces counts its busiest one each day.
    const apps = await sql<UsageApp[]>`
      select app.uri, app.name, app.type, app.url, app.handle, app.icon,
        app.namespaces, busiest.daily
      from observer.app, lateral (
        select array_agg(accounts order by day) as daily from (
          select day, max(accounts) as accounts
          from observer.namespace_activity
          where namespace = any(app.namespaces)
            and day > ${through}::date - ${WINDOW_DAYS}::int
            and day <= ${through}::date
          group by day
        ) per_day
      ) busiest
      order by app.name
    `;
    const gap = apps.find((app) => app.daily?.length !== WINDOW_DAYS);
    if (gap) throw new Error(`missing days for ${gap.namespaces.join()}`);
    return { days: daysEnding(unixDay(through), WINDOW_DAYS), apps };
  },
  [USAGE_TAG],
  { tags: [USAGE_TAG] },
);

export const APPS_PAGE_SIZE = 20;

export const pageCount = (usage: Usage) =>
  Math.ceil(usage.apps.length / APPS_PAGE_SIZE);

const average = (values: number[]) =>
  values.reduce((sum, v) => sum + v, 0) / values.length;

/** Average daily active accounts over the last `range` days. */
export const rangeAverage = (app: UsageApp, range: Range) =>
  average(app.daily.slice(-range));

/** That average against the `range` days before; null when those had none. */
export function rangeChange(app: UsageApp, range: Range): number | null {
  const previous = average(app.daily.slice(-2 * range, -range));
  return previous > 0 ? rangeAverage(app, range) / previous - 1 : null;
}

/** Apps by `rangeAverage`; ties by the 90-day average, then name. */
export const ranked = (usage: Usage, range: Range): UsageApp[] =>
  usage.apps.toSorted(
    (a, b) =>
      rangeAverage(b, range) - rangeAverage(a, range) ||
      rangeAverage(b, 90) - rangeAverage(a, 90) ||
      a.name.localeCompare(b.name),
  );
