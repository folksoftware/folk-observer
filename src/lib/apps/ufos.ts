import { DAY, isoDay } from "./days";
import { getJson, mapPool, paginate, type Params } from "./http";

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

const midnight = (day: number) => `${isoDay(day)}T00:00:00Z`;

/**
 * Estimated distinct accounts that created, updated or deleted any record
 * under the namespace from `first` through `last` (UTC days), each counted
 * once. `/prefix` is the only UFOs endpoint that merges accounts across a
 * namespace's collections.
 */
async function fetchAccounts(namespace: string, first: number, last: number) {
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

  return page.total.dids_estimate;
}

/** Distinct accounts active under the namespace on a UTC day. */
export const fetchActive = (namespace: string, day: number) => fetchAccounts(namespace, day, day);

/** Distinct accounts active under the namespace over `days` UTC days ending with `last`. */
export const fetchWindow = (namespace: string, last: number, days: number) =>
  fetchAccounts(namespace, last - (days - 1) * DAY, last);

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
