import { AtprotoError, UPSTREAM_TIMEOUT_MS } from "./resolve";

const RECORD_REVALIDATE = 30;

const RELAY = "https://bsky.network";

export type RepoDescription = {
  did: string;
  handle?: string;
  didDoc?: unknown;
  collections: string[];
  handleIsCorrect?: boolean;
};

export type RecordValue = Record<string, unknown> & { $type?: string };

export type RepoRecord = {
  uri: string;
  cid: string;
  value: RecordValue;
};

export type ListRecordsResult = {
  records: RepoRecord[];
  cursor?: string;
};

async function xrpcGet<T>(
  pds: string,
  nsid: string,
  params: Record<string, string | number | boolean | undefined>,
): Promise<T> {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      query.set(key, String(value));
    }
  }

  let response: Response;

  try {
    response = await fetch(`${pds}/xrpc/${nsid}?${query}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      next: { revalidate: RECORD_REVALIDATE },
    });
  } catch {
    throw new AtprotoError(`Could not reach ${pds}`, "network");
  }

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;

    try {
      const body = (await response.json()) as {
        error?: string;
        message?: string;
      };

      if (body.error) {
        detail = body.message ? `${body.error}: ${body.message}` : body.error;
      }
    } catch {}

    throw new AtprotoError(`${nsid} failed - ${detail}`, "network");
  }

  return (await response.json()) as T;
}

export function describeRepo(pds: string, repo: string): Promise<RepoDescription> {
  return xrpcGet<RepoDescription>(pds, "com.atproto.repo.describeRepo", {
    repo,
  });
}

export function listRecords(
  pds: string,
  repo: string,
  collection: string,
  options: { limit?: number; cursor?: string; reverse?: boolean } = {},
): Promise<ListRecordsResult> {
  return xrpcGet<ListRecordsResult>(pds, "com.atproto.repo.listRecords", {
    repo,
    collection,
    limit: options.limit ?? 50,
    cursor: options.cursor,
    reverse: options.reverse,
  });
}

export function getRecord(
  pds: string,
  repo: string,
  collection: string,
  rkey: string,
): Promise<RepoRecord> {
  return xrpcGet<RepoRecord>(pds, "com.atproto.repo.getRecord", {
    repo,
    collection,
    rkey,
  });
}

/**
 * Relay-wide discovery. The index is built from firehose history and is not
 * pruned on delete, so a DID here may no longer hold the collection - treat it
 * as a candidate and confirm against the repo itself.
 */
export async function listReposByCollection(collection: string, limit = 200): Promise<string[]> {
  const result = await xrpcGet<{ repos: Array<{ did: string }> }>(
    RELAY,
    "com.atproto.sync.listReposByCollection",
    { collection, limit },
  );

  return result.repos.map((repo) => repo.did);
}

export function blobUrl(pds: string, did: string, cid: string): string {
  const query = new URLSearchParams({ did, cid });

  return `${pds}/xrpc/com.atproto.sync.getBlob?${query}`;
}

/**
 * Blobs arrive in two shapes: the current `{$type:"blob", ref:{$link}}` and the
 * legacy `{cid, mimeType}` still sitting in older records. Both reduce to a
 * CID; anything else is treated as absent rather than trusted, since record
 * values come from arbitrary repos.
 */
export function blobCid(value: unknown): string | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const blob = value as { ref?: { $link?: unknown }; cid?: unknown };

  if (blob.ref && typeof blob.ref === "object") {
    const link = blob.ref.$link;

    if (typeof link === "string" && link) {
      return link;
    }
  }

  return typeof blob.cid === "string" && blob.cid ? blob.cid : null;
}

export function isFolkCollection(nsid: string): boolean {
  return nsid === "lol.folk" || nsid.startsWith("lol.folk.");
}

export function partitionCollections(collections: string[]): {
  folk: string[];
  other: string[];
} {
  const folk: string[] = [];
  const other: string[] = [];

  for (const nsid of collections.toSorted()) {
    (isFolkCollection(nsid) ? folk : other).push(nsid);
  }

  return { folk, other };
}
