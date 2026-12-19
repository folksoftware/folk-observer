import { cache } from "react";
import {
  describeRepo,
  getRecord,
  type ListRecordsResult,
  listRecords,
  type RepoDescription,
  type RepoRecord,
} from "./repo";
import { AtprotoError, type Identity, resolveActor } from "./resolve";
import { normalizeActor } from "./uri";

/**
 * `generateMetadata` and the page body run in the same request and want the
 * same data. React's `cache` memoizes per request, so the identity chain
 * (handle -> DID doc -> PDS) is walked once instead of twice.
 *
 * Keys are strings on purpose: `cache` compares arguments by identity, so a
 * freshly built `Actor` object would miss on every call.
 */

export const loadIdentity = cache(async (actor: string): Promise<Identity> => {
  const parsed = normalizeActor(actor);

  if (!parsed) {
    throw new AtprotoError(`Not a handle or DID: ${actor}`, "invalid-actor");
  }

  return resolveActor(parsed);
});

export const loadRepo = cache((pds: string, did: string): Promise<RepoDescription> =>
  describeRepo(pds, did),
);

export const loadRecords = cache(
  (pds: string, did: string, collection: string, limit: number): Promise<ListRecordsResult> =>
    listRecords(pds, did, collection, { limit }),
);

export const loadRecord = cache(
  (pds: string, did: string, collection: string, rkey: string): Promise<RepoRecord> =>
    getRecord(pds, did, collection, rkey),
);

/**
 * The URL we want indexed. A repo is reachable by handle and by DID; without a
 * canonical the two spellings compete as duplicates. The handle wins when it
 * verifies both ways, otherwise the DID is the only stable name.
 */
export function canonicalActor(
  identity: Pick<Identity, "did" | "handle" | "handleVerified">,
): string {
  return identity.handleVerified && identity.handle ? identity.handle : identity.did;
}

/** What to print for a repo: the verified handle, else the DID. */
export function displayActor(identity: Identity): string {
  return identity.handle ?? identity.did;
}
