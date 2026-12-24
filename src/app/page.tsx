import type { Metadata } from "next";
import { AppsRanking } from "@/components/apps-ranking";
import { rankingMetadata } from "@/lib/apps/metadata";
import { type AppsPage, DEFAULT_RANGE, DEFAULT_RANKING_SORT } from "@/lib/apps/range";
import { getUsage } from "@/lib/apps/usage";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/seo";

const FIRST: AppsPage = { range: DEFAULT_RANGE, sort: DEFAULT_RANKING_SORT, page: 1 };

// The ranking's first page over the default range; rebuilt after each collector run.
export const metadata: Metadata = {
  ...rankingMetadata(FIRST),
  // The layout's title template skips the page in its own segment.
  title: { absolute: `${SITE_TAGLINE} · ${SITE_NAME}` },
};

export default async function Home() {
  return <AppsRanking usage={await getUsage()} {...FIRST} />;
}
