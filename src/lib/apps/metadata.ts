import type { Metadata } from "next";
import { canonicalActor, loadIdentity } from "@/lib/atproto/cached";
import { repoHref } from "@/lib/links";
import { APPS_DESCRIPTION, APPS_TITLE, truncate } from "@/lib/seo";
import { getAppDetail } from "./detail";
import {
  type AppTab,
  appHref,
  appsHref,
  DEFAULT_RANGE,
  type Range,
  rangeLabel,
} from "./range";
import type { UsageApp } from "./usage";

/** The /apps card. Pages that set `openGraph` drop inherited images, so they name it. */
export const APPS_OG_IMAGE = "/apps/opengraph-image";

const pageMetadata = (
  title: string,
  description: string,
  url: string,
): Metadata => ({
  title,
  description,
  alternates: { canonical: url },
  openGraph: {
    type: "website",
    url,
    title,
    description,
    images: [APPS_OG_IMAGE],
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

/** Metadata of an app page. The repo tab mirrors /at/<handle>, which stays the page to index. */
export async function appMetadata(
  app: UsageApp,
  tab: AppTab,
): Promise<Metadata> {
  const { tagline } = await getAppDetail(app.uri);
  const title = `${app.name}${tab === "repo" ? " repo" : ""} - ${APPS_TITLE}`;
  const description = truncate(
    `Daily active accounts, followers and recent records of ${app.name}${tagline ? `: ${tagline}` : "."}`,
  );
  const handle = tab === "repo" ? app.handle : null;
  const url = handle
    ? repoHref(await loadIdentity(handle).then(canonicalActor, () => handle))
    : appHref(app);
  return pageMetadata(title, description, url);
}
