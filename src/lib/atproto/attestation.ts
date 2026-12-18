import * as dagCbor from "@ipld/dag-cbor";
import { p256 } from "@noble/curves/nist.js";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { sha256 as nobleSha256 } from "@noble/hashes/sha2.js";
import { base58btc } from "multiformats/bases/base58";
import { base64 } from "multiformats/bases/base64";
import { CID } from "multiformats/cid";
import { sha256 } from "multiformats/hashes/sha2";

/**
 * CID-first record attestations, per the badge.blue specification. An issuer
 * signs a record that lives in *someone else's* repo, which is what makes an
 * award in a player-writable repo worth anything: the player owns the record,
 * but only the issuer can have signed it.
 *
 * Verification only - this is an observer. The signing half, and the notes on
 * how the recipe was recovered, live in folk.lol's `@folk/shared`.
 *
 * Three details decide whether a signature verifies:
 *
 *   1. `signatures` is stripped before hashing, so a second attestation never
 *      invalidates the first.
 *   2. `$sig` carries `repository`, the DID of the repo holding the record.
 *      Copying a signed record elsewhere changes the CID and breaks it.
 *   3. What is signed is sha256(cid.bytes) - the hash of the CID's 36 bytes,
 *      not the CID bytes and not the dag-cbor digest.
 */

export const SIGNATURE_TYPE = "community.lexicon.attestations.signature";

export type InlineSignature = {
  $type: string;
  /** DID-relative verification method, e.g. `did:plc:folk#attestations`. */
  key: string;
  signature: { $bytes: string };
};

type AttestableRecord = Record<string, unknown> & { signatures?: unknown[] };

/** Multicodec prefixes for the two key types atproto uses, as varint byte pairs. */
const CURVES = {
  "128,36": p256,
  "231,1": secp256k1,
} as const;

function decodeMultikey(multibase: string): {
  curve: typeof p256 | typeof secp256k1;
  key: Uint8Array;
} {
  const bytes = base58btc.decode(multibase);
  const curve = CURVES[`${bytes[0]},${bytes[1]}` as keyof typeof CURVES];

  if (!curve) {
    throw new Error(`unsupported key type: multicodec ${bytes[0]},${bytes[1]}`);
  }

  return { curve, key: bytes.slice(2) };
}

async function attestationPayload(
  record: AttestableRecord,
  meta: Record<string, unknown>,
  repository: string,
): Promise<Uint8Array> {
  const { signatures: _dropped, ...body } = record;
  const { cid: _cid, signature: _signature, ...cleanMeta } = meta;
  const encoded = dagCbor.encode({
    ...body,
    $sig: { ...cleanMeta, repository },
  });
  const cid = CID.createV1(dagCbor.code, await sha256.digest(encoded));

  return nobleSha256(cid.bytes);
}

export function isInlineSignature(value: unknown): value is InlineSignature {
  if (!value || typeof value !== "object") {
    return false;
  }

  const entry = value as InlineSignature;

  return typeof entry.key === "string" && typeof entry.signature?.$bytes === "string";
}

/** False rather than throwing, so a caller can just drop what will not verify. */
export async function verifyAttestation(
  record: AttestableRecord,
  entry: InlineSignature,
  repository: string,
  publicKeyMultibase: string,
): Promise<boolean> {
  try {
    const { curve, key } = decodeMultikey(publicKeyMultibase);
    const { signature, ...meta } = entry;
    const payload = await attestationPayload(record, meta, repository);

    // `$bytes` is plain unpadded base64, not multibase - hence the 'm' prefix.
    return curve.verify(base64.decode(`m${signature.$bytes}`), payload, key, {
      prehash: false,
    });
  } catch {
    return false;
  }
}
