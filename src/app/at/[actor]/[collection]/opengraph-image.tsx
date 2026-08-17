import { ImageResponse } from "next/og";
import { displayActor, loadIdentity, loadRecords } from "@/lib/atproto/cached";
import { isFolkCollection } from "@/lib/atproto/repo";
import { isNsid } from "@/lib/atproto/uri";
import { decodeParam } from "@/lib/links";
import { OG_CONTENT_TYPE, OG_SIZE, OgCard, OgFallback } from "@/lib/og";
import { plural } from "@/lib/seo";

export const alt = "atproto collection on folk.observer";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({
  params,
}: {
  params: Promise<{ actor: string; collection: string }>;
}) {
  const resolved = await params;
  const raw = decodeParam(resolved.actor);
  const collection = decodeParam(resolved.collection);

  try {
    if (!isNsid(collection)) throw new Error("not an NSID");
    const identity = await loadIdentity(raw);
    const { records } = await loadRecords(
      identity.pds,
      identity.did,
      collection,
      100,
    );
    const folk = isFolkCollection(collection);

    return new ImageResponse(
      <OgCard
        eyebrow="collection"
        title={collection}
        subtitle={displayActor(identity)}
        chips={[
          folk ? "folk lexicon" : "external lexicon",
          // listRecords is capped at 100, so anything at the cap is a floor.
          records.length === 100
            ? "100+ records"
            : plural(records.length, "record"),
        ]}
        accentFirstChip={folk}
      />,
      size,
    );
  } catch {
    return new ImageResponse(
      OgFallback("collection", `Could not read ${collection}`),
      size,
    );
  }
}
