import { getJson, mapPool } from "./http";

const APPVIEW = "https://public.api.bsky.app/xrpc/";
const BATCH = 25;

export type Profile = { did: string; handle: string; followersCount?: number };

/**
 * Bluesky AppView profiles, 25 per request. Deleted, deactivated and
 * unknown accounts are left out.
 */
export async function fetchProfiles(dids: string[]): Promise<Profile[]> {
  const batches = Array.from(
    { length: Math.ceil(dids.length / BATCH) },
    (_, i) => dids.slice(i * BATCH, (i + 1) * BATCH),
  );
  const pages = await mapPool(batches, 2, (batch) =>
    getJson<{ profiles: Profile[] }>(
      `${APPVIEW}app.bsky.actor.getProfiles?${new URLSearchParams(batch.map((did) => ["actors", did]))}`,
    ),
  );
  return pages.flatMap((page) => page.profiles);
}
