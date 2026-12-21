import { sql } from "@/lib/db";
import type { Listing } from "./atstore";
import { isoDay } from "./days";

type State = {
  listed: boolean;
  rating: number | null;
  reviews: number | null;
  namespaces: string[] | null;
  scope: string | null;
};

const GONE: State = { listed: false, rating: null, reviews: null, namespaces: null, scope: null };

const sameState = (a: State, b: State) =>
  a.listed === b.listed &&
  a.rating === b.rating &&
  a.reviews === b.reviews &&
  a.scope === b.scope &&
  a.namespaces?.join(" ") === b.namespaces?.join(" ");

/**
 * Stores listings whose tracked fields changed since their latest row, and
 * marks listings at-store stopped returning as gone. A rerun on the same day
 * overwrites that day's row.
 */
export async function collectListingHistory(
  listings: Listing[],
  owned: Map<string, string[]>,
  day: number,
) {
  const latest = await sql<({ uri: string } & State)[]>`
    select distinct on (uri) uri, listed, rating, reviews, namespaces, scope
    from observer.listing_history
    order by uri, day desc
  `;
  const before = new Map(latest.map(({ uri, ...state }) => [uri, state]));
  const current = listings.map((l): [string, State] => [
    l.uri,
    {
      listed: true,
      rating: l.rating,
      reviews: l.reviews,
      namespaces: owned.get(l.uri) ?? [],
      scope: l.scope,
    },
  ]);
  const uris = new Set(listings.map((l) => l.uri));
  const gone = latest
    .filter((row) => row.listed && !uris.has(row.uri))
    .map((row): [string, State] => [row.uri, GONE]);
  const rows = [...current, ...gone].flatMap(([uri, state]) => {
    const previous = before.get(uri);

    return previous && sameState(previous, state) ? [] : [{ uri, day: isoDay(day), ...state }];
  });

  if (rows.length > 0) {
    await sql`
      insert into observer.listing_history ${sql(rows)}
      on conflict (uri, day) do update set
        listed = excluded.listed,
        rating = excluded.rating,
        reviews = excluded.reviews,
        namespaces = excluded.namespaces,
        scope = excluded.scope
    `;
  }

  return rows.length;
}
