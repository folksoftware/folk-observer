import {
  DISALLOWED_TLDS,
  ensureValidDid,
  ensureValidHandle,
  ensureValidNsid,
  ensureValidRecordKey,
  isValidTid,
} from "@atproto/syntax";

export type Actor = { type: "did"; did: string } | { type: "handle"; handle: string };

export type AtUri = {
  actor: Actor;
  collection?: string;
  rkey?: string;
};

function ok(assert: (value: string) => void, value: string): boolean {
  try {
    assert(value);

    return true;
  } catch {
    return false;
  }
}

export function isDid(value: string): boolean {
  return ok(ensureValidDid, value);
}

export function isNsid(value: string): boolean {
  return ok(ensureValidNsid, value);
}

export function isRkey(value: string): boolean {
  return ok(ensureValidRecordKey, value);
}

export function isHandle(value: string): boolean {
  return ok(ensureValidHandle, value);
}

/** Syntax + policy. `laptop.local` is a valid handle but can never resolve. */
export function isResolvableHandle(value: string): boolean {
  if (!isHandle(value)) {
    return false;
  }

  return !DISALLOWED_TLDS.some((tld) => value.endsWith(tld));
}

export function normalizeActor(input: string): Actor | null {
  const value = input
    .trim()
    .replace(/^at:\/\//, "")
    .replace(/^@/, "");

  if (!value) {
    return null;
  }

  if (value.startsWith("did:")) {
    // DIDs are case-sensitive after the method name; handles are not.
    return isDid(value) ? { type: "did", did: value } : null;
  }

  const handle = value.toLowerCase();

  return isHandle(handle) ? { type: "handle", handle } : null;
}

export function parseAtUri(input: string): AtUri | null {
  const trimmed = input.trim();

  if (!trimmed.startsWith("at://")) {
    return null;
  }

  const rest = trimmed.slice("at://".length);

  if (rest.includes("?") || rest.includes("#")) {
    return null;
  }

  const [authority, collection, rkey, ...extra] = rest.split("/");

  if (extra.length > 0) {
    return null;
  }

  const actor = normalizeActor(authority ?? "");

  if (!actor) {
    return null;
  }

  if (collection !== undefined) {
    if (!isNsid(collection)) {
      return null;
    }
  } else if (rkey !== undefined) {
    return null;
  }

  if (rkey !== undefined && !isRkey(rkey)) {
    return null;
  }

  return { actor, collection, rkey };
}

export function actorId(actor: Actor): string {
  return actor.type === "did" ? actor.did : actor.handle;
}

export function formatAtUri({ actor, collection, rkey }: AtUri): string {
  let uri = `at://${actorId(actor)}`;

  if (collection) {
    uri += `/${collection}`;
  }

  if (rkey) {
    uri += `/${rkey}`;
  }

  return uri;
}

const TID_ALPHABET = "234567abcdefghijklmnopqrstuvwxyz";

/** TID rkeys encode creation time, unlike the self-reported `createdAt` field. */
export function tidToDate(value: string): Date | null {
  if (!isValidTid(value)) {
    return null;
  }

  let n = 0n;

  for (const char of value) {
    const index = TID_ALPHABET.indexOf(char);

    if (index < 0) {
      return null;
    }

    n = n * 32n + BigInt(index);
  }

  const millis = Number((n >> 10n) / 1000n);

  return Number.isFinite(millis) ? new Date(millis) : null;
}
