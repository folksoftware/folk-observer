import type { Metadata } from "next";
import { canonicalActor, loadIdentity } from "@/lib/atproto/cached";
import { repoHref } from "@/lib/links";
import { OG_SIZE } from "@/lib/og";
import {
  ACTIVITY_DESCRIPTION,
  ACTIVITY_TITLE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
  truncate,
} from "@/lib/seo";
import { getAppDetail } from "./detail";
import { formatCount } from "./format";
import {
  type AppTab,
  type AppsPage,
  activityHref,
  appHref,
  appsHref,
  DEFAULT_RANGE,
  DEFAULT_RANKING_SORT,
  type Range,
  type RankingSort,
  rangeLabel,
} from "./range";
import { rangeActive, type UsageApp } from "./usage";

/** The /apps card. Pages that set `openGraph` drop inherited images, so they name it. */
const APPS_OG_IMAGE = "/apps/opengraph-image";

type OgImage = { url: string; width: number; height: number; alt: string };

const pageMetadata = (
  title: string,
  description: string,
  url: string,
  image: string | OgImage = APPS_OG_IMAGE,
): Metadata => ({
  title,
  description,
  alternates: { canonical: url },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url,
    title,
    description,
    images: [image],
  },
});

const ACTIVE_NAMES: Record<Range, string> = { 7: "weekly", 30: "monthly", 90: "90-day" };

/** What each sort ranks by, over a range. */
const RANKED_BY: Record<RankingSort, (range: Range) => string> = {
  accounts: (range) => `${ACTIVE_NAMES[range]} active accounts`,
  change: (range) => `growth, ${rangeLabel(range)}`,
  days: (range) => `active days per account, ${rangeLabel(range)}`,
};

/** A ranking page's heading, and its title everywhere but on the home page. */
export const rankingTitle = ({ range, sort, page }: AppsPage) =>
  `Atmosphere apps by ${RANKED_BY[sort](range)}${page === 1 ? "" : `, page ${page}`}`;

/** Metadata of one ranking page, the home page included. Other sorts repeat its apps: not indexed. */
export function rankingMetadata(ranking: AppsPage): Metadata {
  const { range, sort, page } = ranking;
  const url = appsHref(range, sort, page);

  if (url === "/") {
    return pageMetadata(SITE_TAGLINE, SITE_DESCRIPTION, url);
  }

  return {
    ...pageMetadata(
      rankingTitle(ranking),
      `Atmosphere apps ranked by ${ACTIVE_NAMES[range]} active accounts, with growth and daily trend. Counted from public atproto data, updated daily.`,
      url,
    ),
    ...(sort !== DEFAULT_RANKING_SORT && { robots: { index: false } }),
  };
}

/** Metadata of the records table: one page whatever the range, sort and page, out of search. */
export const activityMetadata: Metadata = {
  ...pageMetadata(ACTIVITY_TITLE, ACTIVITY_DESCRIPTION, activityHref(DEFAULT_RANGE)),
  robots: { index: false },
};

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "17,957 monthly active accounts, 49,140 followers", without what the app has none of. */
function appNumbers(app: UsageApp, followers: number | undefined) {
  const accounts = rangeActive(app, DEFAULT_RANGE);

  return [
    accounts > 0 &&
      `${formatCount(accounts)} ${ACTIVE_NAMES[DEFAULT_RANGE]} active ${accounts === 1 ? "account" : "accounts"}`,
    followers && `${formatCount(followers)} ${followers === 1 ? "follower" : "followers"}`,
  ]
    .filter(Boolean)
    .join(", ");
}

/**
 * Metadata of an app page. "atproto" and the numbers set it apart from the
 * app's own site and its namesakes. The repo tab mirrors /at/<handle>, which
 * stays the page to index.
 */
export async function appMetadata(app: UsageApp, tab: AppTab): Promise<Metadata> {
  const { tagline, followers } = await getAppDetail(app.uri);
  const title =
    tab === "repo" ? `${app.name} atproto repo` : `${app.name}: atproto ${app.type} analytics`;
  const numbers = appNumbers(app, followers?.values.at(-1));
  const description = truncate(
    `${app.name} on atproto: ${numbers || "active accounts"}, daily activity and records written. ${capitalized(tagline ?? "")}`,
  );
  const handle = tab === "repo" ? app.handle : null;
  const url = handle
    ? repoHref(await loadIdentity(handle).then(canonicalActor, () => handle))
    : appHref(app);

  return pageMetadata(title, description, url, {
    url: `/og${appHref(app)}`,
    ...OG_SIZE,
    alt: `${app.name}: daily active accounts`,
  });
}
