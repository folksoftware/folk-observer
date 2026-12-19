import { sql } from "@/lib/db";
import { fetchListings } from "./atstore";
import { completeDays, isoDay, WINDOW_DAYS } from "./days";
import { collectFollowers } from "./followers";
import { mapPool } from "./http";
import { assignNamespaces } from "./namespaces";
import { overrides } from "./overrides";
import { fetchActive } from "./ufos";
import { collectWindows } from "./windows";

/**
 * Stores raw data only: UFOs counts for namespace-days missing from Postgres,
 * each inserted as it arrives so a run that dies midway resumes, then the
 * ranges' distinct counts ending with the last day, then the app registry.
 * The registry is replaced last, so readers never see an app whose days are
 * not all stored. Then follower counts of the apps' own accounts.
 * Aggregation happens on read (`getUsage`, `getAppDetail`).
 */
export async function collectApps() {
  const days = completeDays(WINDOW_DAYS);

  const listings = await fetchListings();
  const owned = assignNamespaces(listings, overrides);
  const apps = listings.flatMap(({ scope: _, listedAt, ...listing }) => {
    const namespaces = owned.get(listing.uri);

    return namespaces ? [{ ...listing, listed_at: listedAt, namespaces }] : [];
  });
  const namespaces = [...new Set(apps.flatMap((a) => a.namespaces))];

  const stored = await sql<{ namespace: string; day: string }[]>`
    select namespace, day::text
    from observer.namespace_activity
    where day >= ${isoDay(days[0] as number)}::date
      and namespace = any(${namespaces}::text[])
  `;
  const have = new Set(stored.map((r) => `${r.namespace}@${r.day}`));
  const missing = namespaces.flatMap((namespace) =>
    days
      .filter((day) => !have.has(`${namespace}@${isoDay(day)}`))
      .map((day) => ({ namespace, day })),
  );

  console.log(
    `apps: ${apps.length} of ${listings.length} listings, ${namespaces.length} namespaces, ${missing.length} namespace-days to fetch`,
  );
  await mapPool(missing, 4, async ({ namespace, day }) => {
    const accounts = await fetchActive(namespace, day);

    await sql`
      insert into observer.namespace_activity (namespace, day, accounts)
      values (${namespace}, ${isoDay(day)}, ${accounts})
      on conflict do nothing
    `;
  });

  const last = days.at(-1) as number;
  const windows = await collectWindows(namespaces, last);

  await sql.begin(async (tx) => {
    await tx`delete from observer.app`;
    await tx`insert into observer.app ${tx(apps)}`;
  });

  const dids = [...new Set(apps.flatMap((a) => (a.did ? [a.did] : [])))];
  const followers = await collectFollowers(dids, days);

  return {
    apps: apps.length,
    fetched: missing.length,
    windows,
    followers,
    through: isoDay(last),
  };
}
