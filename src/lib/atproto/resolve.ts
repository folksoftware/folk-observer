import { type Actor, isDid, isHandle, isResolvableHandle } from "./uri";

const PLC_DIRECTORY = "https://plc.directory";
const DOH_ENDPOINT = "https://cloudflare-dns.com/dns-query";
const IDENTITY_REVALIDATE = 300;

/**
 * Hosts here are arbitrary third parties. A dead one can hold a request open
 * for 30s before its proxy gives up, and pages fan out over every repo, so one
 * stalled host would otherwise stall the whole page. Live hosts answer in
 * under a second, but a cold self-hosted PDS has been seen at 2.4s.
 */
export const UPSTREAM_TIMEOUT_MS = 3_000;

export type AtprotoErrorCode =
  | "invalid-actor"
  | "handle-not-found"
  | "did-not-found"
  | "did-mismatch"
  | "no-pds"
  | "network";

export class AtprotoError extends Error {
  readonly code: AtprotoErrorCode;

  constructor(message: string, code: AtprotoErrorCode) {
    super(message);
    this.name = "AtprotoError";
    this.code = code;
  }
}

/** What a page shows when a read fails: protocol errors explain themselves. */
export const failureMessage = (error: unknown) =>
  error instanceof AtprotoError ? error.message : "Unexpected failure";

export type Identity = {
  did: string;
  handle: string | null;
  /** True only when handle -> DID and DID -> handle agree. */
  handleVerified: boolean;
  pds: string;
  signingKey: string | null;
  didDoc: DidDocument;
};

export type DidDocument = {
  id: string;
  alsoKnownAs?: string[];
  verificationMethod?: Array<{
    id: string;
    type?: string;
    controller?: string;
    publicKeyMultibase?: string;
  }>;
  service?: Array<{ id: string; type?: string; serviceEndpoint?: unknown }>;
};

type DohAnswer = { name: string; type: number; data: string };

async function resolveHandleByDns(handle: string): Promise<string | null> {
  const url = `${DOH_ENDPOINT}?name=${encodeURIComponent(`_atproto.${handle}`)}&type=TXT`;
  let response: Response;

  try {
    response = await fetch(url, {
      headers: { accept: "application/dns-json" },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      next: { revalidate: IDENTITY_REVALIDATE },
    });
  } catch {
    return null;
  }

  if (!response.ok) {
    return null;
  }

  const body = (await response.json()) as { Answer?: DohAnswer[] };
  const dids: string[] = [];

  for (const answer of body.Answer ?? []) {
    if (answer.type !== 16) {
      continue;
    }

    // TXT payloads arrive quoted, and long ones are split into chunks.
    const text = answer.data.replace(/"\s+"/g, "").replace(/^"|"$/g, "");

    if (text.startsWith("did=")) {
      dids.push(text.slice(4));
    }
  }

  const [did] = dids;

  if (dids.length !== 1 || !did) {
    return null;
  }

  return isDid(did) ? did : null;
}

async function resolveHandleByHttps(handle: string): Promise<string | null> {
  let response: Response;

  try {
    response = await fetch(`https://${handle}/.well-known/atproto-did`, {
      // Following redirects would let one domain claim another's result.
      redirect: "manual",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      next: { revalidate: IDENTITY_REVALIDATE },
    });
  } catch {
    return null;
  }

  if (!response.ok) {
    return null;
  }

  const text = (await response.text()).trim();

  return isDid(text) ? text : null;
}

/** Returns the DID a handle *claims*. Unverified until the DID doc points back. */
async function resolveHandle(handle: string): Promise<string | null> {
  if (!isResolvableHandle(handle)) {
    return null;
  }

  return (await resolveHandleByDns(handle)) ?? (await resolveHandleByHttps(handle));
}

/** Where a DID's document is published; throws for DIDs atproto does not support. */
export function didDocumentUrl(did: string): string {
  if (!isDid(did)) {
    throw new AtprotoError(`Not a valid DID: ${did}`, "invalid-actor");
  }

  if (did.startsWith("did:plc:")) {
    return `${PLC_DIRECTORY}/${encodeURIComponent(did)}`;
  }

  if (did.startsWith("did:web:")) {
    const host = did.slice("did:web:".length);

    // atproto restricts did:web to bare hostnames; a colon means a path or port.
    if (host.includes(":") || !isResolvableHandle(decodeURIComponent(host))) {
      throw new AtprotoError(`Unsupported did:web identifier: ${did}`, "invalid-actor");
    }

    return `https://${decodeURIComponent(host)}/.well-known/did.json`;
  }

  throw new AtprotoError(`Unsupported DID method: ${did}`, "invalid-actor");
}

async function resolveDidDocument(did: string): Promise<DidDocument> {
  const url = didDocumentUrl(did);
  let response: Response;

  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      next: { revalidate: IDENTITY_REVALIDATE },
    });
  } catch {
    throw new AtprotoError(`Could not reach the DID directory for ${did}`, "network");
  }

  if (!response.ok) {
    throw new AtprotoError(`No DID document for ${did} (HTTP ${response.status})`, "did-not-found");
  }

  const doc = (await response.json()) as DidDocument;

  if (doc.id !== did) {
    throw new AtprotoError(`DID document for ${did} claims to be ${doc.id}`, "did-mismatch");
  }

  return doc;
}

/** The origin of the PDS a DID document names. */
export function getPds(doc: DidDocument): string | null {
  const service = (doc.service ?? []).find((entry) => {
    const id = entry.id.startsWith("#") ? entry.id : `#${entry.id.split("#")[1] ?? ""}`;

    return id === "#atproto_pds" && entry.type === "AtprotoPersonalDataServer";
  });

  if (!service || typeof service.serviceEndpoint !== "string") {
    return null;
  }

  let url: URL;

  try {
    url = new URL(service.serviceEndpoint);
  } catch {
    return null;
  }

  const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";

  if (url.protocol !== "https:" && !(url.protocol === "http:" && isLocal)) {
    return null;
  }

  return url.origin;
}

function getDeclaredHandle(doc: DidDocument): string | null {
  for (const aka of doc.alsoKnownAs ?? []) {
    if (!aka.startsWith("at://")) {
      continue;
    }

    const handle = aka.slice("at://".length).toLowerCase();

    if (isHandle(handle)) {
      return handle;
    }
  }

  return null;
}

/** The Multikey published under a DID-relative fragment, e.g. `#attestations`. */
export function getVerificationKey(doc: DidDocument, fragment: string): string | null {
  const method = (doc.verificationMethod ?? []).find((entry) => entry.id.endsWith(fragment));

  return method?.publicKeyMultibase ?? null;
}

export async function resolveActor(actor: Actor): Promise<Identity> {
  let did: string;
  let handleClaim: string | null = null;

  if (actor.type === "did") {
    did = actor.did;
  } else {
    handleClaim = actor.handle;
    const resolved = await resolveHandle(actor.handle);

    if (!resolved) {
      throw new AtprotoError(`Could not resolve handle ${actor.handle}`, "handle-not-found");
    }

    did = resolved;
  }

  const didDoc = await resolveDidDocument(did);
  const declaredHandle = getDeclaredHandle(didDoc);

  let handleVerified = false;

  if (declaredHandle) {
    handleVerified = handleClaim
      ? declaredHandle === handleClaim
      : (await resolveHandle(declaredHandle)) === did;
  }

  const pds = getPds(didDoc);

  if (!pds) {
    throw new AtprotoError(`${did} has no atproto PDS in its DID document`, "no-pds");
  }

  return {
    did,
    handle: declaredHandle,
    handleVerified,
    pds,
    signingKey: getVerificationKey(didDoc, "#atproto"),
    didDoc,
  };
}
