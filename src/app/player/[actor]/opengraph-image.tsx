import { ImageResponse } from "next/og";
import { decodeParam } from "@/lib/links";
import { OG_CONTENT_TYPE, OG_SIZE, OgCard, OgFallback } from "@/lib/og";
import { loadOgArt } from "@/lib/og-art";
import { loadPlayer } from "@/lib/player";

export const alt = "a FOLK player on folk.observer";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

const MAX_CHIPS = 3;

export default async function Image({
  params,
}: {
  params: Promise<{ actor: string }>;
}) {
  const raw = decodeParam((await params).actor);

  try {
    const player = await loadPlayer(raw);
    // Trait-map portraits would have to be flattened into one image first,
    // which Satori cannot do, so only composited blobs reach the art slot.
    const art = await loadOgArt(player.portrait?.blobUrl ?? null);

    const chips = player.badges
      .map((badge) => badge.name)
      .filter((name): name is string => Boolean(name))
      .slice(0, MAX_CHIPS);

    return new ImageResponse(
      <OgCard
        eyebrow="player"
        title={player.name}
        subtitle={player.handle ? `@${player.handle}` : undefined}
        chips={chips}
        art={art ?? undefined}
      />,
      size,
    );
  } catch {
    return new ImageResponse(
      OgFallback("player", `Could not find ${raw}`),
      size,
    );
  }
}
