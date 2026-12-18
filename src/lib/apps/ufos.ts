import { DAY, isoDay } from "./days";
import { getJson } from "./http";

const UFOS = "https://ufos-api.microcosm.blue";

/**
 * Estimated distinct accounts that created, updated or deleted any record
 * under the namespace on a UTC day. `/prefix` is the only UFOs endpoint that
 * merges accounts across a namespace's collections.
 */
export async function fetchActive(
  namespace: string,
  day: number,
): Promise<number> {
  const params = new URLSearchParams({
    prefix: namespace,
    since: `${isoDay(day)}T00:00:00Z`,
    until: `${isoDay(day + DAY)}T00:00:00Z`,
  });
  const res = await getJson<{ total: { dids_estimate: number } }>(
    `${UFOS}/prefix?${params}`,
  );
  return res.total.dids_estimate;
}
