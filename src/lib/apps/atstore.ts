import { getJson, mapPool, paginate, type Params } from "./http";

const XRPC = "https://atstore.fyi/xrpc/";

export type Listing = {
  uri: string;
  name: string;
  type: "app" | "game";
  url: string | null;
  /** The app's own atproto account, when at-store knows it. */
  handle: string | null;
  did: string | null;
  /** Full size; `iconThumbnail` makes it small. */
  icon: string | null;
  /** Banner, usually OG-sized. */
  hero: string | null;
  tagline: string | null;
  /**
   * Display name of the at-store category: the ecosystem, so an ecosystem's
   * main app has its own name here (Spark: "Spark").
   */
  category: string | null;
  /** Genres, e.g. `social`, `audio`. */
  tags: string[];
  rating: number | null;
  reviews: number;
  /** Links besides `url`, e.g. source code. */
  links: string[];
  /** When the listing was created on at-store, ISO 8601. */
  listedAt: string | null;
  scope: string;
};

type SearchPage = {
  listings: {
    uri: string;
    name: string;
    listingType: "app" | "game";
    categorySlug: string;
    category?: string | null;
    appTags?: string[];
    productAccountHandle: string | null;
    iconUrl?: string | null;
    heroImageUrl?: string | null;
    tagline?: string | null;
    rating?: number | null;
    reviewCount?: number;
  }[];
  cursor?: string;
};

type Detail = {
  externalUrl: string | null;
  productAccountDid?: string | null;
  links?: { uri: string }[];
  createdAt?: string;
};

const xrpc = <T>(method: string, params: Params) => getJson<T>(`${XRPC}${method}`, params);

// Apps and games only: `protocol/*` listings are SDKs and servers without a login.
export async function fetchListings(): Promise<Listing[]> {
  const found = await paginate(async (cursor) => {
    const page = await xrpc<SearchPage>("fyi.atstore.directory.searchListings", {
      limit: "100",
      sort: "alphabetical",
      cursor,
    });

    return { items: page.listings, cursor: page.listings.length > 0 ? page.cursor : undefined };
  });
  const apps = found.filter((l) => !l.categorySlug.startsWith("protocol"));

  return mapPool(apps, 3, async (l) => {
    const [detail, auth] = await Promise.all([
      xrpc<Detail>("fyi.atstore.directory.getListing", { uri: l.uri }),
      xrpc<{ scope: string | null }>("fyi.atstore.directory.getListingAuth", {
        uri: l.uri,
      }),
    ]);

    return {
      uri: l.uri,
      name: l.name,
      type: l.listingType,
      url: detail.externalUrl,
      handle: l.productAccountHandle,
      did: detail.productAccountDid ?? null,
      icon: l.iconUrl ?? null,
      hero: l.heroImageUrl || null,
      tagline: l.tagline || null,
      category: l.category || null,
      tags: l.appTags ?? [],
      rating: l.rating ?? null,
      reviews: l.reviewCount ?? 0,
      links: (detail.links ?? [])
        .map((link) => link.uri)
        .filter((uri) => uri !== detail.externalUrl),
      listedAt: detail.createdAt ?? null,
      scope: auth.scope ?? "",
    };
  });
}
