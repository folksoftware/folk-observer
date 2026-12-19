import { ImageResponse } from "next/og";
import { DEFAULT_RANGE, RANGES, rangeLabel } from "@/lib/apps/range";
import { getUsage, ranked } from "@/lib/apps/usage";
import { OG_CONTENT_TYPE, OG_SIZE, OgCard } from "@/lib/og";
import { APPS_TITLE } from "@/lib/seo";

export const alt = `${APPS_TITLE}, by daily active accounts`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  const usage = await getUsage();
  const leaders = ranked(usage, DEFAULT_RANGE)
    .slice(0, 3)
    .map((app) => app.name);

  return new ImageResponse(
    <OgCard
      eyebrow="atmosphere"
      title="apps"
      subtitle={`daily active accounts, from public records. top: ${leaders.join(", ")}.`}
      chips={[`${usage.apps.length} apps`, RANGES.map(rangeLabel).join(" · "), "public records"]}
    />,
    size,
  );
}
