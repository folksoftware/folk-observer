import { sql } from "@/lib/db";
import { isoDay } from "../days";
import { LOOKBACK, replayDay } from "../jetstream";
import { resolveHosts } from "./hosts";
import { TANGLED, tangledRows } from "./rows";
import { storeDay } from "./store";

/**
 * Stores what happened on Tangled on `day`, for its dashboard. A day older than Jetstream's lookback is gone
 * from it and has to come from the archive (`scripts/load-tangled.ts`).
 */
export async function collectTangled(day: number) {
  const [stored] = await sql`
    select 1 from observer.tangled_person where day = ${isoDay(day)}::date limit 1
  `;

  if (stored) {
    return 0;
  }

  if (Date.now() / 1000 - day >= LOOKBACK) {
    console.warn(`tangled: ${isoDay(day)} is past Jetstream's lookback`);

    return 0;
  }

  const commits = await replayDay([`${TANGLED}.*`], day);

  await storeDay(day, tangledRows(commits));
  await resolveHosts();

  return commits.length;
}
