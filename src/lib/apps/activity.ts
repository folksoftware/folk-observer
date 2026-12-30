import { sql } from "@/lib/db";
import { isoDay } from "./days";
import { mapPool } from "./http";
import { fetchDay } from "./ufos";

/**
 * Fetches the namespace-days missing from Postgres: accounts and writes per
 * child. One statement per day as it arrives, so a killed run resumes. Not a
 * transaction: each would hold the only connection for four round trips.
 */
export async function collectDays(namespaces: string[], days: number[]) {
  const stored = await sql<{ namespace: string; day: string }[]>`
    select namespace, day::text
    from observer.namespace_activity
    where day >= ${isoDay(days[0] as number)}::date
      and namespace = any(${namespaces}::text[])
  `;
  const have = new Set(stored.map((r) => `${r.namespace}@${r.day}`));
  const missing = namespaces.flatMap((namespace) =>
    days
      .filter((day) => !have.has(`${namespace}@${isoDay(day)}`))
      .map((day) => ({ namespace, day })),
  );

  console.log(`days: ${missing.length} namespace-days to fetch`);
  await mapPool(missing, 4, async ({ namespace, day }) => {
    const { accounts, children } = await fetchDay(namespace, day);
    const iso = isoDay(day);
    const rows = children.map((c) => ({ namespace, day: iso, ...c }));

    const withChildren =
      rows.length > 0
        ? sql`
            with children as (
              insert into observer.child_activity ${sql(rows)} on conflict do nothing
            )
          `
        : sql``;

    await sql`
      ${withChildren}
      insert into observer.namespace_activity (namespace, day, accounts)
      values (${namespace}, ${iso}, ${accounts})
      on conflict do nothing
    `;
  });

  return missing.length;
}
