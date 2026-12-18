import { unstable_cache } from "next/cache";
import { fetchProfiles } from "./appview";
import { DAY } from "./days";
import { fetchCollections, fetchRecords } from "./ufos";

/** Collections unseen for this many days have nothing recent to show. */
export const RECENT_DAYS = 30;
const SHOWN = 10;

export type RecentRecord = {
  did: string;
  /** Null when the AppView has no valid handle for the account. */
  handle: string | null;
  collection: string;
  rkey: string;
  /** Unix seconds UFOs saw the write. */
  time: number;
  /** The record's `text`, `title` or `name`, if it has one. */
  text: string | null;
};

const excerpt = (record: Record<string, unknown>) => {
  const text = record.text ?? record.title ?? record.name;
  return typeof text === "string" && text.trim() ? text : null;
};

/**
 * The latest writes UFOs saw under an app's namespaces, merged by time.
 * Cached for half an hour, which also sets how often an app page regenerates.
 */
export const getRecentRecords = unstable_cache(
  async (namespaces: string[]): Promise<RecentRecord[]> => {
    const since = new Date(Date.now() - RECENT_DAYS * DAY * 1000).toISOString();
    const collections = await fetchCollections(namespaces, since);
    if (collections.length === 0) return [];

    const recent = (await fetchRecords(collections))
      .toSorted((a, b) => b.time_us - a.time_us)
      .slice(0, SHOWN);
    const profiles = await fetchProfiles([
      ...new Set(recent.map((r) => r.did)),
    ]);
    const handles = new Map(
      profiles
        .filter((p) => p.handle !== "handle.invalid")
        .map((p) => [p.did, p.handle]),
    );
    return recent.map((r) => ({
      did: r.did,
      handle: handles.get(r.did) ?? null,
      collection: r.collection,
      rkey: r.rkey,
      time: Math.floor(r.time_us / 1e6),
      text: excerpt(r.record),
    }));
  },
  ["app-records"],
  { revalidate: 1800 },
);
