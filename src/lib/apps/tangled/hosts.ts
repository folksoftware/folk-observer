import { sql } from "@/lib/db";
import { getJson, mapPool } from "../http";

type Doc = { service?: { id: string; serviceEndpoint: string }[] };

const documentUrl = (did: string) =>
  did.startsWith("did:web:")
    ? `https://${did.slice("did:web:".length)}/.well-known/did.json`
    : `https://plc.directory/${did}`;

async function hostOf(did: string) {
  // Deleted accounts and dead domains stay unknown rather than end the run.
  const doc = await getJson<Doc>(documentUrl(did), {}).catch(() => null);
  const endpoint = doc?.service?.find((s) => s.id.endsWith("#atproto_pds"))?.serviceEndpoint;

  return endpoint ? (URL.parse(endpoint)?.hostname ?? null) : null;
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
    const host = await hostOf(did);

    await sql`insert into observer.tangled_host ${sql({ did, host })} on conflict do nothing`;
  });

  return missing.length;
}
