import { sql } from "@/lib/db";
import { collectDays } from "./activity";
import { fetchListings } from "./atstore";
import { completeDays, isoDay, WINDOW_DAYS } from "./days";
import { findDomainNamespaces } from "./domain-namespaces";
import { collectFollowers } from "./followers";
import { collectListingHistory } from "./listing-history";
import { assignNamespaces } from "./namespaces";
import { overrides } from "./overrides";
import { collectTangled } from "./tangled/collect";
import { collectWindows } from "./windows";

/**
 * Stores raw data only, in order: listing changes, missing namespace-days,
 * range windows, the app registry, follower counts, Tangled's day. The registry goes after
 * the counts, so readers never see an app whose days are not all stored.
 * Aggregation happens on read (`getUsage`, `getAppDetail`).
 */
export async function collectApps() {
  const days = completeDays(WINDOW_DAYS);
  const last = days.at(-1) as number;

  const listings = await fetchListings();
  const declared = assignNamespaces(listings, overrides);
  const byDomain = await findDomainNamespaces(listings, declared, last);
  const owned = new Map([...declared, ...byDomain]);
  const apps = listings.flatMap(({ scope: _, listedAt, ...listing }) => {
    const namespaces = owned.get(listing.uri);

    return namespaces ? [{ ...listing, listed_at: listedAt, namespaces }] : [];
  });
  const namespaces = [...new Set(apps.flatMap((a) => a.namespaces))];

  console.log(
    `apps: ${apps.length} of ${listings.length} listings, ${namespaces.length} namespaces`,
  );

  const listingChanges = await collectListingHistory(listings, owned, last);
  const fetched = await collectDays(namespaces, days);
  const windows = await collectWindows(namespaces, last);

  await sql.begin(async (tx) => {
    await tx`delete from observer.app`;
    await tx`insert into observer.app ${tx(apps)}`;
  });

  const dids = [...new Set(apps.flatMap((a) => (a.did ? [a.did] : [])))];
  const followers = await collectFollowers(dids, days);
  const tangled = await collectTangled(last);

  return {
    apps: apps.length,
    listingChanges,
    fetched,
    windows,
    followers,
    tangled,
    through: isoDay(last),
  };
}
