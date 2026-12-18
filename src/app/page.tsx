import type { Metadata } from "next";
import { AppsRanking } from "@/components/apps-ranking";
import { rankingMetadata } from "@/lib/apps/metadata";
import { DEFAULT_RANGE } from "@/lib/apps/range";
import { getUsage } from "@/lib/apps/usage";
import { APPS_TITLE, SITE_NAME } from "@/lib/seo";

// The ranking's first page over the default range; rebuilt after each collector run.
export const metadata: Metadata = {
  ...rankingMetadata(DEFAULT_RANGE, 1),
  // The layout's title template skips the page in its own segment.
  title: { absolute: `${APPS_TITLE} · ${SITE_NAME}` },
};

export default async function Home() {
  return (
    <AppsRanking usage={await getUsage()} range={DEFAULT_RANGE} page={1} />
  );
}
