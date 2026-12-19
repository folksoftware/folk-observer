import { unstable_cache } from "next/cache";
import { sql } from "@/lib/db";
import type { Listing } from "./atstore";
import { DAY, unixDay, WINDOW_DAYS } from "./days";
import { USAGE_TAG } from "./usage";

/** Daily values, oldest first; `days` in unix seconds, 00:00 UTC. */
export type Series = { days: number[]; values: number[] };

/** What the app page shows beyond `UsageApp`. */
export type AppDetail = Pick<
  Listing,
  "did" | "hero" | "tagline" | "category" | "tags" | "rating" | "reviews" | "links"
> & {
  /** `YYYY-MM-DD` the at-store listing was created. */
  listedAt: string | null;
  /** Followers of the app's own account; null without one or before its first collection. */
  followers: Series | null;
};

/**
 * One app's listing fields and follower history, by listing URI. Follower
 * rows cover the latest `WINDOW_DAYS` stored; a day a run missed repeats the
 * day before.
 */
export const getAppDetail = unstable_cache(
  async (uri: string): Promise<AppDetail> => {
    const [app] = await sql<Omit<AppDetail, "followers">[]>`
      select did, hero, tagline, category, tags, rating, reviews, links,
        listed_at::date::text as "listedAt"
      from observer.app where uri = ${uri}
    `;

    if (!app) {
      throw new Error(`no app ${uri}`);
    }

    const rows = app.did
      ? await sql<{ day: string; followers: number }[]>`
          select day::text, followers from observer.account_followers
          where did = ${app.did} and day > (
            select max(day) from observer.account_followers where did = ${app.did}
          ) - ${WINDOW_DAYS}::int
          order by day
        `
      : [];

    return { ...app, followers: rows.length > 0 ? fillDays(rows) : null };
  },
  ["app-detail"],
  { tags: [USAGE_TAG] },
);

function fillDays(rows: { day: string; followers: number }[]): Series {
  const byDay = new Map(rows.map((r) => [unixDay(r.day), r.followers]));
  const first = unixDay(rows[0]?.day as string);
  const last = unixDay(rows.at(-1)?.day as string);
  const days: number[] = [];
  const values: number[] = [];

  for (let day = first; day <= last; day += DAY) {
    days.push(day);
    values.push(byDay.get(day) ?? (values.at(-1) as number));
  }

  return { days, values };
}
