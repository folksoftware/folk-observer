import { type DidDocument, didDocumentUrl, getPds } from "@/lib/atproto/resolve";
import { sql } from "@/lib/db";
import { getJson, mapPool } from "../http";

async function hostOf(did: string) {
  const pds = getPds(await getJson<DidDocument>(didDocumentUrl(did), {}));

  return pds && new URL(pds).hostname;
}

/** Looks up the server of every repository and person not looked up before. */
export async function resolveHosts() {
  const missing = await sql<{ did: string }[]>`
    select did from (
      select did from observer.tangled_repo
      union select did from observer.tangled_person
    ) account
    where not exists (select from observer.tangled_host h where h.did = account.did)
  `;

  await mapPool(missing, 10, async ({ did }) => {
    // Deleted accounts and dead domains stay unknown rather than end the run.
    const host = await hostOf(did).catch(() => null);

    await sql`insert into observer.tangled_host ${sql({ did, host })} on conflict do nothing`;
  });

  return missing.length;
}
