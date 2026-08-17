import { ImageResponse } from "next/og";
import { getFolkLexicons, getFolkRepos } from "@/lib/folk";
import { OG_CONTENT_TYPE, OG_SIZE, OgCard } from "@/lib/og";
import { plural, SITE_NAME, SITE_TAGLINE } from "@/lib/seo";

export const alt = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  // The relay may be unreachable; the card still has to render, just without counts.
  const { lexicons } = await getFolkLexicons().catch(() => ({ lexicons: [] }));
  const repos = await getFolkRepos(lexicons).catch(() => []);

  const chips =
    lexicons.length > 0 || repos.length > 0
      ? [
          plural(lexicons.length, "folk lexicon"),
          plural(repos.length, "repo"),
          "read-only",
        ]
      : ["atproto", "read-only"];

  return new ImageResponse(
    <OgCard
      eyebrow="atproto"
      title="folk observer"
      subtitle="A projection of the atmosphere. Repos host the records; this only reads them."
      chips={chips}
    />,
    size,
  );
}
