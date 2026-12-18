import { unstable_cache } from "next/cache";
import { fetchProfiles } from "./appview";
import { DAY } from "./days";
import { getJson, mapPool } from "./http";

const UFOS = "https://ufos-api.microcosm.blue";
// Collections unseen for this long have nothing recent to show.
const ACTIVE_DAYS = 30;
const SHOWN = 10;

type Child =
  | { type: "collection"; nsid: string }
  | { type: "prefix"; prefix: string };

type UfosRecord = {
  did: string;
  collection: string;
  rkey: string;
  /** When UFOs saw the write. */
  time_us: number;
  record: Record<string, unknown>;
};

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

/** Direct children of a prefix seen since `since`, all pages. */
async function fetchChildren(prefix: string, since: string) {
  const children: Child[] = [];
  let cursor: string | undefined;
  do {
    const params = new URLSearchParams({
      prefix,
      since,
      limit: "200",
      ...(cursor ? { cursor } : {}),
    });
    const page = await getJson<{ children: Child[]; cursor: string | null }>(
      `${UFOS}/prefix?${params}`,
    );
    children.push(...page.children);
    cursor = page.cursor ?? undefined;
  } while (cursor);
  return children;
}

/** Collections under the prefixes, one level of nested groups at a time. */
async function fetchCollections(prefixes: string[], since: string) {
  const found: string[] = [];
  let level = prefixes;
  while (level.length > 0) {
    const children = (
      await mapPool(level, 4, (prefix) => fetchChildren(prefix, since))
    ).flat();
    level = [];
    for (const child of children) {
      if (child.type === "collection") found.push(child.nsid);
      else level.push(child.prefix);
    }
  }
  return found;
}

const excerpt = (record: Record<string, unknown>) => {
  const text = record.text ?? record.title ?? record.name;
  return typeof text === "string" && text.trim() ? text : null;
};

/**
 * The latest writes UFOs saw under an app's namespaces: it keeps about 40
 * per collection, merged here by time. Cached for half an hour, which also
 * sets how often an app page regenerates.
 */
export const getRecentRecords = unstable_cache(
  async (namespaces: string[]): Promise<RecentRecord[]> => {
    const since = new Date(Date.now() - ACTIVE_DAYS * DAY * 1000).toISOString();
    const collections = await fetchCollections(namespaces, since);
    if (collections.length === 0) return [];

    const records = await getJson<UfosRecord[]>(
      `${UFOS}/records?${new URLSearchParams({ collection: collections.join(",") })}`,
    );
    const recent = records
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
