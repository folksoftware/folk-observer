/**
 * Loads Tangled events downloaded from Jetstream's archive, a day at a time, up
 * to the last day the file holds in full. Safe to run again.
 *
 * node --env-file=.env.local --import ./scripts/resolve-ts.mjs scripts/load-tangled.ts <events.ndjson>
 */
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { completeDays, DAY, isoDay } from "@/lib/apps/days";
import type { Commit } from "@/lib/apps/jetstream";
import { resolveHosts } from "@/lib/apps/tangled/hosts";
import { TANGLED, tangledRows } from "@/lib/apps/tangled/rows";
import { storeDay } from "@/lib/apps/tangled/store";

/** `t` in microseconds, `c` without the namespace. */
type Line = {
  t: number;
  did: string;
  op: Commit["operation"];
  c: string;
  rkey: string;
  r?: Commit["record"];
};

const file = process.argv[2];

if (!file) {
  throw new Error("usage: load-tangled.ts <events.ndjson>");
}

const byDay = new Map<number, Commit[]>();

for await (const text of createInterface({ input: createReadStream(file) })) {
  const { t, did, op, c, rkey, r } = JSON.parse(text) as Line;
  const day = Math.floor(t / 1e6 / DAY) * DAY;
  const commits = byDay.get(day) ?? [];

  commits.push({
    did,
    collection: `${TANGLED}.${c}`,
    operation: op,
    rkey,
    time: new Date(t / 1000).toISOString(),
    record: r,
  });
  byDay.set(day, commits);
}

const lastComplete = completeDays(1)[0] as number;
const days = [...byDay.keys()]
  .toSorted((a, b) => a - b)
  .slice(0, -1)
  .filter((day) => day <= lastComplete);

for (const day of days) {
  const rows = tangledRows(byDay.get(day) as Commit[]);

  // oxlint-disable-next-line no-await-in-loop -- later days build on earlier ones
  await storeDay(day, rows);
  console.log(
    `${isoDay(day)}: ${rows.people.length} people, ${rows.tickets.length} tickets, ${rows.repos.length} repos, ${rows.stars.length} stars`,
  );
}

console.log(`${await resolveHosts()} servers looked up`);
process.exit(0);
