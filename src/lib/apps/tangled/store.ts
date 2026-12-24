import type { TransactionSql } from "postgres";
import { sql } from "@/lib/db";
import { isoDay } from "../days";
import type { RecordKey, TangledRows } from "./rows";

// Postgres takes 65,534 parameters a statement; the widest row has 8.
const CHUNK = 5_000;

async function inChunks<T>(rows: T[], insert: (chunk: T[]) => Promise<unknown>) {
  for (let i = 0; i < rows.length; i += CHUNK) {
    // oxlint-disable-next-line no-await-in-loop -- one transaction, one connection
    await insert(rows.slice(i, i + CHUNK));
  }
}

/** Deletes records from `table`, whose `key` columns hold the account and the record key. */
const deleteRecords = (
  tx: TransactionSql,
  table: string,
  key: [did: string, rkey: string],
  records: RecordKey[],
) =>
  inChunks(
    records,
    (chunk) => tx`
      delete from ${tx(table)}
      where (${tx(key)}) in (
        select * from unnest(
          ${chunk.map((r) => r.did)}::text[], ${chunk.map((r) => r.rkey)}::text[]
        )
      )
    `,
  );

async function storeTickets(tx: TransactionSql, rows: TangledRows) {
  await inChunks(
    rows.tickets,
    (chunk) => tx`
      insert into observer.tangled_ticket as t ${tx(chunk)}
      on conflict (repo, number) do update set
        pull = excluded.pull,
        state = excluded.state,
        resolved_at = case
          when t.state = excluded.state then t.resolved_at
          else excluded.resolved_at
        end,
        seen_at = excluded.seen_at
      where excluded.seen_at > t.seen_at
    `,
  );
  await deleteRecords(tx, "observer.tangled_ticket", ["repo", "number"], rows.deletedTickets);
}

async function storeStars(tx: TransactionSql, rows: TangledRows) {
  await inChunks(
    rows.stars,
    (chunk) => tx`insert into observer.tangled_star ${tx(chunk)} on conflict do nothing`,
  );
  await deleteRecords(tx, "observer.tangled_star", ["did", "rkey"], rows.deletedStars);
}

/**
 * Applies one UTC day in one transaction, so a day with people is a day fully
 * stored. Days go oldest first; storing one again changes nothing.
 */
export const storeDay = (day: number, rows: TangledRows) =>
  sql.begin(async (tx) => {
    const people = rows.people.map((person) => ({ day: isoDay(day), ...person }));

    await inChunks(
      people,
      (chunk) => tx`
        insert into observer.tangled_person ${tx(chunk)}
        on conflict (day, did) do update set joined = excluded.joined, org = excluded.org
      `,
    );
    await inChunks(
      rows.repos,
      (chunk) => tx`
        insert into observer.tangled_repo as r ${tx(chunk)}
        on conflict (did) do update set
          owner = excluded.owner,
          name = excluded.name,
          ci = excluded.ci,
          source = excluded.source,
          seen_at = excluded.seen_at
        where excluded.seen_at >= r.seen_at
      `,
    );
    await storeTickets(tx, rows);
    await storeStars(tx, rows);
  });
