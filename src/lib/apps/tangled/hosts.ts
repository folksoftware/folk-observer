import { AtprotoError, type DidDocument, didDocumentUrl, getPds } from "@/lib/atproto/resolve";
import { sql } from "@/lib/db";
import { getJson, mapPool } from "../http";

/** The DID is unsupported or its document gone, as opposed to a server not answering now. */
const isFinal = (error: unknown) =>
  error instanceof AtprotoError ||
  (error instanceof Error && (error.cause === 404 || error.cause === 410));

/** The server in an account's DID document: null if it has none, undefined if that is not known now. */
export async function hostOf(did: string): Promise<string | null | undefined> {
  try {
    const pds = getPds(await getJson<DidDocument>(didDocumentUrl(did)));

    return pds && new URL(pds).hostname;
  } catch (error) {
    return isFinal(error) ? null : undefined;
  }
}

/**
 * Looks up the server of every repository and person without a stored answer.
 * Lookups that fail for now are left to the next run.
 */
export async function resolveHosts() {
  const missing = await sql<{ did: string }[]>`
    select did from (
      select did from observer.tangled_repo
      union select did from observer.tangled_person
    ) account
    where not exists (select from observer.tangled_host h where h.did = account.did)
  `;

  const hosts = await mapPool(missing, 10, async ({ did }) => {
    const host = await hostOf(did);

    if (host !== undefined) {
      await sql`insert into observer.tangled_host ${sql({ did, host })} on conflict do nothing`;
    }

    return host;
  });
  const failed = hosts.filter((host) => host === undefined).length;

  if (failed > 0) {
    console.warn(`tangled: ${failed} server lookups failed, left to the next run`);
  }

  return missing.length - failed;
}
