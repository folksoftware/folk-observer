/**
 * Writes of every app over a range, from `child_activity`: volume, writes per
 * active account, operation mix, children. Aggregated on read, behind the Next
 * data cache like `getUsage`.
 */
import { unstable_cache } from "next/cache";
import { sql } from "@/lib/db";
import { DAY, daysEnding, isoDay, unixDay } from "./days";
import type { Range, Sort } from "./range";
import { USAGE_TAG } from "./usage";

export type Mix = { creates: number; updates: number; deletes: number };

export type ChildWrites = Mix & {
  child: string;
  /** Else a prefix. One name can be both (`sh.tangled.repo`, `sh.tangled.repo.*`): two children. */
  collection: boolean;
  /** Daily accounts summed over the range. */
  accountDays: number;
};

export type AppWrites = Mix & {
  uri: string;
  name: string;
  icon: string | null;
  namespaces: string[];
  /** Daily active accounts summed over the range (busiest namespace per day). */
  accountDays: number;
  /** Daily writes, aligned with `Activity.days`. */
  daily: number[];
  children: ChildWrites[];
};

export type Activity = { days: number[]; apps: AppWrites[] };

export const writesOf = (mix: Mix) => mix.creates + mix.updates + mix.deletes;

/**
 * A child's name below the app's first namespace (`org.tangled.git` is `git`),
 * others whole; `.*` marks a prefix.
 */
export function childLabel(
  app: { namespaces: string[] },
  { child, collection }: Pick<ChildWrites, "child" | "collection">,
) {
  const first = `${app.namespaces[0]}.`;
  const name = child.startsWith(first) ? child.slice(first.length) : child;

  return collection ? name : `${name}.*`;
}

export const getActivity = unstable_cache(
  async (range: Range): Promise<Activity> => {
    const [{ through } = { through: null }] = await sql<{ through: string | null }[]>`
      select min(last)::text as through from (
        select max(day) as last from observer.namespace_activity
        where namespace in (select unnest(namespaces) from observer.app)
        group by namespace
      ) per_namespace
    `;

    if (!through) {
      throw new Error("no apps data: run the collector");
    }

    // The day before the range: lower bounds are exclusive.
    const before = isoDay(unixDay(through) - range * DAY);
    const apps = await sql<Omit<AppWrites, "children">[]>`
      select app.uri, app.name, app.icon, app.namespaces,
        sum(d.accounts)::float8 as "accountDays",
        coalesce(sum(w.creates), 0)::float8 as creates,
        coalesce(sum(w.updates), 0)::float8 as updates,
        coalesce(sum(w.deletes), 0)::float8 as deletes,
        array_agg(coalesce(w.creates + w.updates + w.deletes, 0)::float8 order by d.day) as daily
      from observer.app
      cross join lateral (
        select day, max(accounts) as accounts
        from observer.namespace_activity
        where namespace = any(app.namespaces)
          and day > ${before}::date and day <= ${through}::date
        group by day
      ) d
      left join lateral (
        select sum(creates) as creates, sum(updates) as updates, sum(deletes) as deletes
        from observer.child_activity
        where namespace = any(app.namespaces) and day = d.day
      ) w on true
      group by app.uri
    `;
    const children = await sql<(ChildWrites & { uri: string })[]>`
      select app.uri, c.child, c.collection,
        sum(c.accounts)::float8 as "accountDays",
        sum(c.creates)::float8 as creates,
        sum(c.updates)::float8 as updates,
        sum(c.deletes)::float8 as deletes
      from observer.app
      join observer.child_activity c on c.namespace = any(app.namespaces)
      where c.day > ${before}::date and c.day <= ${through}::date
      group by app.uri, c.child, c.collection
      order by "accountDays" desc, c.child, c.collection desc
    `;
    const byApp = Map.groupBy(children, (c) => c.uri);

    return {
      days: daysEnding(unixDay(through), range),
      apps: apps.map((app) => ({
        ...app,
        children: (byApp.get(app.uri) ?? []).map(({ uri: _, ...child }) => child),
      })),
    };
  },
  ["app-writes"],
  { tags: [USAGE_TAG] },
);

/** Writes per active account-day of an app or a child; 0 without activity. */
export const perAccount = (writes: Mix & { accountDays: number }) =>
  writes.accountDays > 0 ? writesOf(writes) / writes.accountDays : 0;

const SORT_KEYS: Record<Sort, (app: AppWrites) => number> = {
  writes: writesOf,
  accounts: (app) => app.accountDays,
  intensity: perAccount,
};

/** Apps with activity in the range, busiest first by `sort`. */
export const sortedApps = (activity: Activity, sort: Sort) =>
  activity.apps
    .filter((app) => app.accountDays > 0)
    .toSorted((a, b) => SORT_KEYS[sort](b) - SORT_KEYS[sort](a) || a.name.localeCompare(b.name));
