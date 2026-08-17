import { ImageResponse } from "next/og";
import { displayActor, loadIdentity, loadRecord } from "@/lib/atproto/cached";
import { isFolkCollection } from "@/lib/atproto/repo";
import { formatAtUri, isNsid, isRkey, tidToDate } from "@/lib/atproto/uri";
import { avatarBlobUrl } from "@/lib/avatar";
import { BADGE_AWARD, isBadgeCollection, loadBadge } from "@/lib/badge";
import { decodeParam } from "@/lib/links";
import { OG_CONTENT_TYPE, OG_SIZE, OgCard, OgFallback } from "@/lib/og";
import { loadOgArt } from "@/lib/og-art";
import { recordFields, summarizeRecord } from "@/lib/record-summary";

export const alt = "atproto record on folk.observer";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({
  params,
}: {
  params: Promise<{ actor: string; collection: string; rkey: string }>;
}) {
  const resolved = await params;
  const raw = decodeParam(resolved.actor);
  const collection = decodeParam(resolved.collection);
  const rkey = decodeParam(resolved.rkey);

  try {
    if (!isNsid(collection) || !isRkey(rkey)) throw new Error("bad path");
    const identity = await loadIdentity(raw);
    const record = await loadRecord(
      identity.pds,
      identity.did,
      collection,
      rkey,
    );

    const created = tidToDate(rkey);
    const summary = summarizeRecord(record.value);
    const display = displayActor(identity);

    const badge = isBadgeCollection(collection)
      ? await loadBadge(collection, record.value, {
          pds: identity.pds,
          did: identity.did,
          uri: formatAtUri({
            actor: { type: "did", did: identity.did },
            collection,
            rkey,
          }),
          display,
        })
      : null;
    // A composited profile avatar is a single blob and drops straight into the
    // art slot. Trait-map profiles would have to be layered into one image
    // first, which Satori cannot do, so those cards stay text-only.
    const avatar =
      collection === "lol.folk.profile"
        ? avatarBlobUrl(record.value.avatar, {
            pds: identity.pds,
            did: identity.did,
          })
        : null;
    const art = await loadOgArt(badge?.imageUrl ?? avatar);

    // An award's own fields are all refs and signatures, so `summarizeRecord`
    // finds nothing to say and the card would title itself with a bare rkey.
    // The definition is where the human-readable name lives.
    const title = badge?.name ?? summary ?? rkey;
    const subtitle = badge
      ? collection === BADGE_AWARD
        ? `awarded to ${display}`
        : (badge.description ?? display)
      : summary
        ? `${rkey} · ${display}`
        : display;

    const chips = [
      collection,
      ...(created ? [created.toISOString().slice(0, 10)] : []),
      ...(summary || badge ? [] : recordFields(record.value, 3)),
    ];

    return new ImageResponse(
      <OgCard
        eyebrow={badge ? "badge" : "record"}
        title={title}
        subtitle={subtitle}
        chips={chips}
        accentFirstChip={isFolkCollection(collection)}
        art={art ?? undefined}
      />,
      size,
    );
  } catch {
    return new ImageResponse(
      OgFallback("record", `Could not read ${rkey}`),
      size,
    );
  }
}
