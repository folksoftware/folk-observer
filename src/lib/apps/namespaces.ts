import type { Listing } from "./atstore";

// Bluesky and protocol records carry no marker of the app that wrote them.
export const PLATFORM_ROOTS = new Set(["app.bsky", "chat.bsky", "com.atproto", "tools.ozone"]);

// Hosting domains shared by unrelated apps: their registrable domain says nothing about ownership.
export const SHARED_HOSTS = new Set([
  "pages.dev",
  "github.io",
  "vercel.app",
  "netlify.app",
  "workers.dev",
  "fly.dev",
  "onrender.com",
  "deno.dev",
  "web.app",
  "replit.app",
  "tngl.io",
  "bsky.social",
]);

const addTo = <K, V>(map: Map<K, Set<V>>, key: K, value: V) =>
  map.set(key, (map.get(key) ?? new Set()).add(value));

export const reverse = (domain: string) => domain.split(".").toReversed().join(".");
export const registrable = (host: string) => host.split(".").slice(-2).join(".");
const root = (nsid: string) => nsid.split(".").slice(0, 2).join(".");

// "a.b.c.d" -> ["a.b", "a.b.c"]: candidate namespaces, shortest first.
const prefixesOf = (nsid: string) => {
  const parts = nsid.split(".");

  return parts.slice(2).map((_, i) => parts.slice(0, i + 2).join("."));
};

// Collections (and permission sets) an OAuth scope asks to write, in both permission syntaxes:
// `repo:<nsid>?action=create` and `repo?collection=<a>&collection=<b>`.
export function scopeNsids(scope: string): string[] {
  const nsids = scope.split(/\s+/).flatMap((token) => {
    const match = /^(repo|include)([:?])(.*)$/.exec(token);

    if (!match) {
      return [];
    }

    const [, resource, separator, rest = ""] = match;

    if (separator === ":") {
      return [rest.split("?")[0] ?? ""];
    }

    return new URLSearchParams(rest).getAll(resource === "repo" ? "collection" : "nsid");
  });

  return [...new Set(nsids)].filter(
    (n) => /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+){2,}$/.test(n) && !PLATFORM_ROOTS.has(root(n)),
  );
}

// The listing's own site. A URL deeper than one path segment (`tangled.org/owner/repo`,
// `cavu.games/g/drift`) is a page on someone else's site and claims no domain.
export const siteHost = (url: string | null) => {
  if (!url) {
    return null;
  }

  const { hostname, pathname } = new URL(url);

  if (pathname.split("/").filter(Boolean).length >= 2) {
    return null;
  }

  return hostname.replace(/^www\./, "");
};

// Namespace -> the one listing whose web domain it is (full host, or registrable domain if unique).
function domainOwners(listings: Listing[]): Map<string, string> {
  const claims = new Map<string, Set<string>>();

  for (const l of listings) {
    const host = siteHost(l.url);

    if (!host?.includes(".")) {
      continue;
    }

    addTo(claims, reverse(host), l.uri);

    if (!SHARED_HOSTS.has(registrable(host))) {
      addTo(claims, reverse(registrable(host)), l.uri);
    }
  }

  return new Map(
    [...claims]
      .filter(([, uris]) => uris.size === 1)
      .map(([ns, uris]) => [ns, [...uris][0] as string]),
  );
}

export type Override = { add?: string[]; remove?: string[] };

// Who owns the namespaces a listing asks to write:
// 1. a namespace on the listing's own domain is its own, and then the only one it gets;
// 2. a namespace on another listing's domain goes to that listing (TabHoard writes BookHive's);
// 3. otherwise, a root (`a.b`) no other listing asks for is the listing's own.
// Shared roots (`site.standard`, `community.lexicon`, `actor.rpg`, ...) count for nobody else.
export function assignNamespaces(
  listings: Listing[],
  overrides: Record<string, Override>,
): Map<string, string[]> {
  const nsids = new Map(listings.map((l) => [l.uri, scopeNsids(l.scope)]));
  const declaredBy = new Map<string, Set<string>>();

  for (const [uri, list] of nsids) {
    for (const r of list.map(root)) {
      addTo(declaredBy, r, uri);
    }
  }

  const domainOwner = domainOwners(listings);
  const owned = new Map<string, Set<string>>();

  for (const [uri, list] of nsids) {
    const onOwnDomain = new Set<string>();
    const exclusive = new Set<string>();

    for (const nsid of list) {
      const prefixes = prefixesOf(nsid);
      const ownDomain = prefixes.find((p) => domainOwner.get(p) === uri);
      const otherDomain = prefixes.findLast((p) => domainOwner.has(p));

      if (ownDomain) {
        onOwnDomain.add(ownDomain);
      } else if (otherDomain) {
        addTo(owned, domainOwner.get(otherDomain) as string, otherDomain);
      } else if (declaredBy.get(root(nsid))?.size === 1) {
        exclusive.add(root(nsid));
      }
    }

    for (const ns of onOwnDomain.size > 0 ? onOwnDomain : exclusive) {
      addTo(owned, uri, ns);
    }
  }

  for (const [uri, { add = [], remove = [] }] of Object.entries(overrides)) {
    const kept = [...(owned.get(uri) ?? []), ...add].filter((ns) => !remove.includes(ns));

    owned.set(uri, new Set(kept));
  }

  // Keep the shortest namespaces: "a.b" already covers "a.b.c".
  return new Map(
    [...owned]
      .map(([uri, set]) => {
        const list = [...set].toSorted();

        return [
          uri,
          list.filter((ns) => !list.some((other) => ns.startsWith(`${other}.`))),
        ] as const;
      })
      .filter(([, list]) => list.length > 0),
  );
}
