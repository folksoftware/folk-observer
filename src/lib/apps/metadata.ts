import type { Metadata } from "next";
import { APPS_DESCRIPTION, APPS_TITLE } from "@/lib/seo";
import { appsHref, DEFAULT_RANGE, type Range, rangeLabel } from "./range";

/** The /apps card. Pages that set `openGraph` drop inherited images, so they name it. */
export const APPS_OG_IMAGE = "/apps/opengraph-image";

/** Metadata of one ranking page, the home page included. */
export function rankingMetadata(range: Range, page: number): Metadata {
  const title = [
    APPS_TITLE,
    range === DEFAULT_RANGE ? null : rangeLabel(range),
    page === 1 ? null : `page ${page}`,
  ]
    .filter(Boolean)
    .join(", ");
  const url = appsHref(range, page);
  return {
    title,
    description: APPS_DESCRIPTION,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title,
      description: APPS_DESCRIPTION,
      images: [APPS_OG_IMAGE],
    },
  };
}
