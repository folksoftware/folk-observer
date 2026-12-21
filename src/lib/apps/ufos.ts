import { DAY, isoDay } from "./days";
import { getJson, mapPool, paginate, type Params } from "./http";

const UFOS = "https://ufos-api.microcosm.blue";

type Stats = { creates: number; updates: number; deletes: number; dids_estimate: number };

type Child = ({ type: "collection"; nsid: string } | { type: "prefix"; prefix: string }) & Stats;

type PrefixPage = {
  total: Stats;
  children: Child[];
  cursor: string | null;
};

/** Writes under one child of a namespace: a collection or the next NSID level. */
export type ChildActivity = {
  child: string;
  collection: boolean;
  accounts: number;
  creates: number;
  updates: number;
  deletes: number;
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

const midnight = (day: number) => `${isoDay(day)}T00:00:00Z`;

/**
 * Writes under the namespace from `first` through `last` (UTC days). Only
 * `/prefix` merges accounts across a namespace's collections.
 */
async function fetchPrefix(namespace: string, first: number, last: number) {
  const page = await prefixPage({
    prefix: namespace,
    since: midnight(first),
    until: midnight(last + DAY),
    limit: "200",
  });

  // `total` merges only the children on the page.
  if (page.cursor) {
    throw new Error(`${namespace} has over 200 children: UFOs total would be partial`);
  }

  return page;
}

/** Distinct accounts active under the namespace on a UTC day, and writes per child that had any. */
export async function fetchDay(namespace: string, day: number) {
  const page = await fetchPrefix(namespace, day, day);
  const children: ChildActivity[] = page.children.map((c) => ({
    child: c.type === "collection" ? c.nsid : c.prefix,
    collection: c.type === "collection",
    accounts: c.dids_estimate,
    creates: c.creates,
    updates: c.updates,
    deletes: c.deletes,
  }));

  return { accounts: page.total.dids_estimate, children };
}

/** Distinct accounts active under the namespace over `days` UTC days ending with `last`. */
export async function fetchWindow(namespace: string, last: number, days: number) {
  const page = await fetchPrefix(namespace, last - (days - 1) * DAY, last);

  return page.total.dids_estimate;
}

/** Direct children of a prefix seen since `since`, all pages. */
const fetchChildren = (prefix: string, since: string) =>
  paginate(async (cursor) => {
    const page = await prefixPage({ prefix, since, limit: "200", cursor });

    return { items: page.children, cursor: page.cursor };
  });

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
