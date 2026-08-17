import { ImageResponse } from "next/og";
import { displayActor, loadIdentity, loadRepo } from "@/lib/atproto/cached";
import { partitionCollections } from "@/lib/atproto/repo";
import { decodeParam } from "@/lib/links";
import { OG_CONTENT_TYPE, OG_SIZE, OgCard, OgFallback } from "@/lib/og";
import { hostOf, plural, shortenDid } from "@/lib/seo";

export const alt = "atproto repo on folk.observer";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({
  params,
}: {
  params: Promise<{ actor: string }>;
}) {
  const raw = decodeParam((await params).actor);

  try {
    const identity = await loadIdentity(raw);
    const repo = await loadRepo(identity.pds, identity.did);
    const { folk, other } = partitionCollections(repo.collections);

    return new ImageResponse(
      <OgCard
        eyebrow="repo"
        title={displayActor(identity)}
        subtitle={shortenDid(identity.did)}
        chips={[
          plural(folk.length, "folk collection"),
          plural(other.length, "other collection"),
          hostOf(identity.pds),
        ]}
        accentFirstChip={folk.length > 0}
      />,
      size,
    );
  } catch {
    return new ImageResponse(OgFallback("repo", `Could not read ${raw}`), size);
  }
}
