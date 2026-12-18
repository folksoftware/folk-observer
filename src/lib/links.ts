import { type AtUri, actorId } from "./atproto/uri";

/** Next hands route params still percent-encoded (`did%3Aplc%3A...`). */
export function decodeParam(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function repoHref(actor: string): string {
  return `/at/${encodeURIComponent(actor)}`;
}

/** The artist-facing view of a repo: one player, no technical surface. */
export function playerHref(actor: string): string {
  return `/player/${encodeURIComponent(actor)}`;
}

export function collectionHref(actor: string, collection: string): string {
  return `${repoHref(actor)}/${encodeURIComponent(collection)}`;
}

export function recordHref(actor: string, collection: string, rkey: string): string {
  return `${collectionHref(actor, collection)}/${encodeURIComponent(rkey)}`;
}

export function hrefForAtUri(uri: AtUri): string {
  const actor = actorId(uri.actor);

  if (uri.collection && uri.rkey) {
    return recordHref(actor, uri.collection, uri.rkey);
  }

  if (uri.collection) {
    return collectionHref(actor, uri.collection);
  }

  return repoHref(actor);
}
