import { loadIdentity, loadRecord } from "./atproto/cached";
import { blobCid, blobUrl, type RecordValue } from "./atproto/repo";
import { actorId, parseAtUri } from "./atproto/uri";
import { hrefForAtUri } from "./links";

export const BADGE_AWARD = "community.lexicon.badge.award";
const BADGE_DEFINITION = "community.lexicon.badge.definition";

export function isBadgeCollection(nsid: string): boolean {
  return nsid === BADGE_AWARD || nsid === BADGE_DEFINITION;
}

export type Badge = {
  name: string | null;
  description: string | null;
  /** Absolute `getBlob` URL on the definition author's PDS, when present. */
  imageUrl: string | null;
  /** at-uri of the definition record this badge renders from. */
  definitionUri: string;
  /** Local page for that definition, or null when the uri is unroutable. */
  definitionHref: string | null;
  /** Repo that published the definition — the party vouching for the award. */
  issuer: string;
  issuedAt: string | null;
};

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function buildBadge(
  definition: RecordValue,
  ctx: { pds: string; did: string; uri: string; issuer: string },
  issuedAt: string | null,
): Badge {
  const cid = blobCid(definition.image);
  const parsed = parseAtUri(ctx.uri);
  return {
    name: str(definition.name),
    description: str(definition.description),
    imageUrl: cid ? blobUrl(ctx.pds, ctx.did, cid) : null,
    definitionUri: ctx.uri,
    definitionHref: parsed ? hrefForAtUri(parsed) : null,
    issuer: ctx.issuer,
    issuedAt,
  };
}

/**
 * An award only carries a strongRef to its definition, and that definition
 * usually lives in a *different* repo (the issuer's), on a different PDS. So
 * the image cannot be resolved from the record on screen alone: we follow the
 * ref, resolve the issuer's identity, and read the blob from their host.
 *
 * A definition record renders itself, no second hop needed.
 *
 * Returns null rather than throwing — a badge that will not resolve should cost
 * the page a panel, not the whole render.
 */
export async function loadBadge(
  collection: string,
  value: RecordValue,
  self: { pds: string; did: string; uri: string; display: string },
): Promise<Badge | null> {
  if (collection === BADGE_DEFINITION) {
    return buildBadge(
      value,
      { pds: self.pds, did: self.did, uri: self.uri, issuer: self.display },
      str(value.createdAt),
    );
  }
  if (collection !== BADGE_AWARD) return null;

  const ref = value.badge;
  const uri = str((ref as { uri?: unknown } | undefined)?.uri);
  if (!uri) return null;

  const parsed = parseAtUri(uri);
  if (!parsed?.collection || !parsed.rkey) return null;

  try {
    const issuer = await loadIdentity(actorId(parsed.actor));
    const record = await loadRecord(
      issuer.pds,
      issuer.did,
      parsed.collection,
      parsed.rkey,
    );
    return buildBadge(
      record.value,
      {
        pds: issuer.pds,
        did: issuer.did,
        uri,
        issuer: issuer.handle ?? issuer.did,
      },
      str(value.issued) ?? str(value.createdAt),
    );
  } catch {
    return null;
  }
}
