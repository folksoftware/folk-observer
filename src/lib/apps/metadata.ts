import type { Metadata } from "next";
import { canonicalActor, loadIdentity } from "@/lib/atproto/cached";
import { repoHref } from "@/lib/links";
import { OG_SIZE } from "@/lib/og";
import {
  ACTIVITY_DESCRIPTION,
  ACTIVITY_TITLE,
  APPS_DESCRIPTION,
  APPS_TITLE,
  SITE_NAME,
  truncate,
} from "@/lib/seo";
import { getAppDetail } from "./detail";
import {
  type AppTab,
  activityHref,
  appHref,
  appsHref,
  DEFAULT_RANGE,
  type Range,
  rangeLabel,
} from "./range";
import type { UsageApp } from "./usage";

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

/** Metadata of one ranking page, the home page included. */
export function rankingMetadata(range: Range, page: number): Metadata {
  const title = [
    APPS_TITLE,
    range === DEFAULT_RANGE ? null : rangeLabel(range),
    page === 1 ? null : `page ${page}`,
  ]
    .filter(Boolean)
    .join(", ");

  return pageMetadata(title, APPS_DESCRIPTION, appsHref(range, page));
}

/** Metadata of the records table: one page whatever the range, sort and page, out of search. */
export const activityMetadata: Metadata = {
  ...pageMetadata(ACTIVITY_TITLE, ACTIVITY_DESCRIPTION, activityHref(DEFAULT_RANGE)),
  robots: { index: false },
};

/** Metadata of an app page. The repo tab mirrors /at/<handle>, which stays the page to index. */
export async function appMetadata(app: UsageApp, tab: AppTab): Promise<Metadata> {
  const { tagline } = await getAppDetail(app.uri);
  const title = `${app.name}${tab === "repo" ? " repo" : ""} - ${APPS_TITLE}`;
  const description = truncate(
    `Active accounts, followers and records written by ${app.name}${tagline ? `: ${tagline}` : "."}`,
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
