import { sql } from "@/lib/db";
import { DAY, isoDay } from "./days";
import { mapPool } from "./http";
import { RANGES } from "./range";
import { fetchWindow } from "./ufos";

type Window = { days: number; last: number };

/**
 * Distinct accounts per namespace over each range ending with `last`, and over
 * the range before it, which its change compares against. Daily counts cannot
 * give these: an account active on several days counts once. Only windows
 * missing from Postgres are fetched; on later runs the range before is
 * usually stored already. A namespace's windows go in with one insert, so a
 * reader finding any window ending with `last` finds all of them.
 */
export async function collectWindows(namespaces: string[], last: number) {
  const wanted: Window[] = RANGES.flatMap((days) => [
    { days, last },
    { days, last: last - days * DAY },
  ]);
  const stored = await sql<{ namespace: string; day: string; days: number }[]>`
    select namespace, day::text, days
    from observer.namespace_window
    where namespace = any(${namespaces}::text[])
      and day = any(${wanted.map((w) => isoDay(w.last))}::date[])
  `;
  const have = new Set(stored.map((r) => `${r.namespace}@${r.day}@${r.days}`));
  const missing = namespaces.flatMap((namespace) => {
    const windows = wanted.filter((w) => !have.has(`${namespace}@${isoDay(w.last)}@${w.days}`));

    return windows.length > 0 ? [{ namespace, windows }] : [];
  });
  const count = missing.reduce((sum, m) => sum + m.windows.length, 0);

  console.log(`windows: ${count} to fetch for ${missing.length} namespaces`);
  await mapPool(missing, 4, async ({ namespace, windows }) => {
    const rows = await mapPool(windows, 1, async ({ days, last: end }) => ({
      namespace,
      day: isoDay(end),
      days,
      accounts: await fetchWindow(namespace, end, days),
    }));

    await sql`
      insert into observer.namespace_window ${sql(rows)}
      on conflict do nothing
    `;
  });

  return count;
}
