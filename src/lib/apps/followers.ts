import { tidToDate } from "@/lib/atproto/uri";
import { sql } from "@/lib/db";
import { fetchProfiles } from "./appview";
import { DAY, isoDay } from "./days";
import { getJson, mapPool } from "./http";

const CONSTELLATION = "https://constellation.microcosm.blue/xrpc/";

type Backlinks = { records: { rkey: string }[]; cursor: string | null };

/**
 * Unix seconds of each current follow of `did` made at or after `since`, by
 * TID record key, from Constellation's backlink index. Pages come newest
 * first, so a page with none that recent ends the walk.
 */
async function fetchFollowTimes(did: string, since: number) {
  const times: number[] = [];
  let cursor: string | undefined;
  do {
    // oxlint-disable-next-line no-await-in-loop -- pages follow each other
    const page = await getJson<Backlinks>(
      `${CONSTELLATION}blue.microcosm.links.getBacklinks`,
      {
        subject: did,
        source: "app.bsky.graph.follow:subject",
        limit: "100",
        cursor,
      },
    );
    const recent = page.records
      .map((r) => (tidToDate(r.rkey)?.getTime() ?? 0) / 1000)
      .filter((t) => t >= since);
    times.push(...recent);
    cursor = recent.length > 0 ? (page.cursor ?? undefined) : undefined;
  } while (cursor);
  return times;
}

/**
 * Followers at the end of each of `days`: today's count minus the follows
 * made after that day. Follows removed since are invisible, so earlier days
 * come out slightly low.
 */
async function reconstruct(did: string, count: number, days: number[]) {
  const times = await fetchFollowTimes(did, (days[0] as number) + DAY);
  return days.map((day) => ({
    did,
    day: isoDay(day),
    followers: Math.max(0, count - times.filter((t) => t >= day + DAY).length),
  }));
}

/**
 * Stores each account's AppView follower count as the last of `days`.
 * Accounts with no rows yet get all of `days`, reconstructed. Each account's
 * rows go in with one insert, so a run that dies midway resumes cleanly.
 */
export async function collectFollowers(dids: string[], days: number[]) {
  const profiles = await fetchProfiles(dids);
  const known = await sql<{ did: string }[]>`
    select distinct did from observer.account_followers
    where did = any(${dids}::text[])
  `;
  const seen = new Set(known.map((r) => r.did));
  const last = isoDay(days.at(-1) as number);
  const fresh = profiles.filter((p) => !seen.has(p.did));
  console.log(
    `followers: ${profiles.length} accounts, ${fresh.length} to reconstruct`,
  );
  await mapPool(profiles, 3, async ({ did, followersCount = 0 }) => {
    const rows = seen.has(did)
      ? [{ did, day: last, followers: followersCount }]
      : await reconstruct(did, followersCount, days);
    await sql`
      insert into observer.account_followers ${sql(rows)}
      on conflict do nothing
    `;
  });
  return { accounts: profiles.length, reconstructed: fresh.length };
}
