import { isInlineSignature, verifyAttestation } from "./atproto/attestation";
import { loadIdentity, loadRecord } from "./atproto/cached";
import { blobCid, blobUrl, type RecordValue } from "./atproto/repo";
import { getVerificationKey } from "./atproto/resolve";
import { actorId, parseAtUri } from "./atproto/uri";
import { folkAuthority } from "./folk";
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
  provenance: BadgeProvenance;
};

/**
 * `folk`      - defined by FOLK and, for an award, signed by its key for this
 *               exact record in this exact repo.
 * `unsigned`  - a FOLK definition with no valid attestation. Anyone can write
 *               this into their own repo; it is a claim, not an achievement.
 * `external`  - another issuer's badge. Real, just not FOLK's to vouch for.
 */
export type BadgeProvenance = "folk" | "unsigned" | "external";

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/**
 * An award is a record in the *player's* repo, so its content proves nothing on
 * its own. What counts is an attestation over it by FOLK's `#attestations` key,
 * bound to the repo it sits in.
 */
async function attestedByFolk(award: RecordValue, repository: string): Promise<boolean> {
  const authority = await folkAuthority().catch(() => null);

  if (!authority) {
    return false;
  }

  const publicKey = getVerificationKey(authority.didDoc, "#attestations");

  if (!publicKey) {
    return false;
  }

  const entries = Array.isArray(award.signatures) ? award.signatures : [];

  for (const entry of entries) {
    if (!isInlineSignature(entry)) {
      continue;
    }

    if (entry.key !== `${authority.did}#attestations`) {
      continue;
    }

    // oxlint-disable-next-line no-await-in-loop -- the first valid signature settles it
    if (await verifyAttestation(award, entry, repository, publicKey)) {
      return true;
    }
  }

  return false;
}

async function isFolkRepo(did: string): Promise<boolean> {
  const authority = await folkAuthority().catch(() => null);

  return authority?.did === did;
}

function buildBadge(
  definition: RecordValue,
  ctx: {
    pds: string;
    did: string;
    uri: string;
    issuer: string;
    provenance: BadgeProvenance;
  },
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
    provenance: ctx.provenance,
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
      {
        pds: self.pds,
        did: self.did,
        uri: self.uri,
        issuer: self.display,
        provenance: (await isFolkRepo(self.did)) ? "folk" : "external",
      },
      str(value.createdAt),
    );
  }

  if (collection !== BADGE_AWARD) {
    return null;
  }

  const ref = value.badge;
  const uri = str((ref as { uri?: unknown } | undefined)?.uri);

  if (!uri) {
    return null;
  }

  const parsed = parseAtUri(uri);

  if (!parsed?.collection || !parsed.rkey) {
    return null;
  }

  try {
    const issuer = await loadIdentity(actorId(parsed.actor));
    const record = await loadRecord(issuer.pds, issuer.did, parsed.collection, parsed.rkey);
    let provenance: BadgeProvenance = "external";

    if (await isFolkRepo(issuer.did)) {
      provenance = (await attestedByFolk(value, self.did)) ? "folk" : "unsigned";
    }

    return buildBadge(
      record.value,
      {
        pds: issuer.pds,
        did: issuer.did,
        uri,
        issuer: issuer.handle ?? issuer.did,
        provenance,
      },
      str(value.issued) ?? str(value.createdAt),
    );
  } catch {
    return null;
  }
}
