import { DAY, isoDay } from "./days";
import { getJson, mapPool, type Params } from "./http";

const UFOS = "https://ufos-api.microcosm.blue";

type Child = { type: "collection"; nsid: string } | { type: "prefix"; prefix: string };

type PrefixPage = {
  total: { dids_estimate: number };
  children: Child[];
  cursor: string | null;
};

type UfosRecord = {
  did: string;
  collection: string;
  rkey: string;
  /** When UFOs saw the write. */
  time_us: number;
  record: Record<string, unknown>;
};

const prefixPage = (params: Params) => getJson<PrefixPage>(`${UFOS}/prefix`, params);

/**
 * Estimated distinct accounts that created, updated or deleted any record
 * under the namespace on a UTC day. `/prefix` is the only UFOs endpoint that
 * merges accounts across a namespace's collections.
 */
export async function fetchActive(namespace: string, day: number): Promise<number> {
  const page = await prefixPage({
    prefix: namespace,
    since: `${isoDay(day)}T00:00:00Z`,
    until: `${isoDay(day + DAY)}T00:00:00Z`,
  });

  return page.total.dids_estimate;
}

/** Direct children of a prefix seen since `since`, all pages. */
async function fetchChildren(prefix: string, since: string) {
  const children: Child[] = [];
  let cursor: string | undefined;

  do {
    // oxlint-disable-next-line no-await-in-loop -- pages follow each other
    const page = await prefixPage({ prefix, since, limit: "200", cursor });

    children.push(...page.children);
    cursor = page.cursor ?? undefined;
  } while (cursor);

  return children;
}

/** Collections under the prefixes seen since `since`, one level at a time. */
export async function fetchCollections(prefixes: string[], since: string) {
  const found: string[] = [];
  let level = prefixes;

  while (level.length > 0) {
    const children =
      // oxlint-disable-next-line no-await-in-loop -- each level comes from the one before
      (await mapPool(level, 4, (prefix) => fetchChildren(prefix, since))).flat();

    level = [];

    for (const child of children) {
      if (child.type === "collection") {
        found.push(child.nsid);
      } else {
        level.push(child.prefix);
      }
    }
  }

  return found;
}

/** The latest records UFOs saw in the collections, about 40 per collection. */
export const fetchRecords = (collections: string[]) =>
  getJson<UfosRecord[]>(`${UFOS}/records`, {
    collection: collections.join(","),
  });
