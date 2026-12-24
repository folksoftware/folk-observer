import type { Listing } from "./atstore";
import { WINDOW_DAYS } from "./days";
import { mapPool } from "./http";
import { PLATFORM_ROOTS, registrable, reverse, SHARED_HOSTS, siteHost } from "./namespaces";
import { fetchWindow } from "./ufos";

type Claim = {
  uri: string;
  namespace: string;
  /** The listing is the domain's site or account, not a page on it. */
  exact: boolean;
};

const claimable = (domain: string) =>
  domain.includes(".") && !SHARED_HOSTS.has(domain) && !PLATFORM_ROOTS.has(reverse(domain));

const overlaps = (a: string, b: string) =>
  a === b || a.startsWith(`${b}.`) || b.startsWith(`${a}.`);

// The site's full host, then the handle. Not the parent domain of a subdomain: it often holds
// other projects of the same author (fightskyone.bisks.net, bakery.minomobi.com).
function claimsOf({ uri, url, handle }: Listing): Claim[] {
  const host = siteHost(url);
  const domains: { domain: string; exact: boolean }[] = [];

  if (url && host) {
    domains.push({ domain: host, exact: new URL(url).pathname === "/" });
  }

  if (handle && !SHARED_HOSTS.has(registrable(handle))) {
    domains.push({ domain: handle, exact: true });
  }

  return domains
    .filter(({ domain }) => claimable(domain))
    .map(({ domain, exact }) => ({ uri, namespace: reverse(domain), exact }));
}

// The only exact claimant, or without exact claims the only claimant.
function ownerOf(claims: Claim[]): string | null {
  const exact = claims.filter((c) => c.exact);
  const uris = new Set((exact.length > 0 ? exact : claims).map((c) => c.uri));

  return uris.size === 1 ? ([...uris][0] as string) : null;
}

/** Namespaces each listing without one may own by its domain, in order of preference. */
export function domainCandidates(
  listings: Listing[],
  owned: Map<string, string[]>,
): Map<string, string[]> {
  const claims = listings.flatMap(claimsOf);
  const byNamespace = Map.groupBy(claims, (c) => c.namespace);
  const taken = [...owned.values()].flat();
  const candidates = new Map<string, string[]>();

  for (const { uri, namespace } of claims) {
    const list = candidates.get(uri) ?? [];

    if (
      !owned.has(uri) &&
      !list.includes(namespace) &&
      !taken.some((ns) => overlaps(ns, namespace)) &&
      ownerOf(byNamespace.get(namespace) ?? []) === uri
    ) {
      candidates.set(uri, [...list, namespace]);
    }
  }

  return candidates;
}

/**
 * Many OAuth scopes name no collection (empty, or `transition:generic`). Their
 * listings get the first namespace on their own domain that UFOs saw writes
 * under in the stored window.
 */
export async function findDomainNamespaces(
  listings: Listing[],
  owned: Map<string, string[]>,
  last: number,
): Promise<Map<string, string[]>> {
  const candidates = [...domainCandidates(listings, owned)];
  const found = await mapPool(
    candidates,
    4,
    async ([uri, namespaces]): Promise<[string, string[]][]> => {
      for (const namespace of namespaces) {
        // oxlint-disable-next-line no-await-in-loop -- later candidates only matter without earlier ones
        if ((await fetchWindow(namespace, last, WINDOW_DAYS)) > 0) {
          return [[uri, [namespace]]];
        }
      }

      return [];
    },
  );

  return new Map(found.flat());
}
