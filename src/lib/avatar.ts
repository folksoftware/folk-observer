import { cache } from "react";
import { blobCid, blobUrl, getRecord } from "./atproto/repo";
import { resolveActor } from "./atproto/resolve";
import { LEXICON_AUTHORITY } from "./folk";

const CATALOG = "lol.folk.meta.avatar";

type BlobRef = {
  $type: "blob";
  ref: { $link: string };
  mimeType: string;
  size: number;
};

export type CatalogTrait = {
  key: string;
  image?: BlobRef;
  src?: string;
  color?: string;
  label?: string;
};

export type CatalogSlot = {
  id: string;
  render: "color" | "image" | "fixed";
  label?: string;
  traits: CatalogTrait[];
};

export type AvatarCatalog = { slots: CatalogSlot[]; updatedAt?: string };

export type Layer =
  | { kind: "color"; color: string; slot: string; key: string }
  | { kind: "image"; url: string; slot: string; key: string };

/**
 * Newer profiles store the avatar as a single pre-composited blob instead of a
 * map of catalog trait keys. Both shapes are live in the wild, so the shape of
 * `avatar` — not the record's age — decides which renderer applies.
 *
 * The blob lives in the *profile owner's* repo, unlike catalog trait art, which
 * is served from the lexicon authority. Passing the wrong pair yields a 404.
 */
export function avatarBlobUrl(
  avatar: unknown,
  owner: { pds: string; did: string },
): string | null {
  const cid = blobCid(avatar);
  return cid ? blobUrl(owner.pds, owner.did, cid) : null;
}

/** The catalog as published by the game. No local copy: if it is unreachable, no portrait. */
export const getAvatarCatalog = cache(
  async (): Promise<{
    catalog: AvatarCatalog;
    pds: string;
    did: string;
  } | null> => {
    try {
      const authority = await resolveActor({
        type: "handle",
        handle: LEXICON_AUTHORITY,
      });
      const record = await getRecord(
        authority.pds,
        authority.did,
        CATALOG,
        "self",
      );
      return {
        catalog: record.value as unknown as AvatarCatalog,
        pds: authority.pds,
        did: authority.did,
      };
    } catch {
      return null;
    }
  },
);

/**
 * Resolve a profile's chosen trait keys against the catalog into an ordered list
 * of layers, bottom first. An absent or unknown key falls back to the slot's
 * first trait, so a profile with no avatar still renders the default portrait.
 */
export function buildDrawPlan(
  catalog: AvatarCatalog,
  chosen: Record<string, unknown> | undefined,
  ctx: { pds: string; did: string },
): Layer[] {
  const layers: Layer[] = [];

  for (const slot of catalog.slots ?? []) {
    const want =
      typeof chosen?.[slot.id] === "string"
        ? (chosen[slot.id] as string)
        : undefined;
    const trait =
      slot.render === "fixed"
        ? slot.traits[0]
        : (slot.traits.find((t) => t.key === want) ?? slot.traits[0]);
    if (!trait) continue;

    if (slot.render === "color") {
      if (trait.color)
        layers.push({
          kind: "color",
          color: trait.color,
          slot: slot.id,
          key: trait.key,
        });
      continue;
    }

    const url = trait.image
      ? ctx.pds && blobUrl(ctx.pds, ctx.did, trait.image.ref.$link)
      : trait.src;
    if (url) layers.push({ kind: "image", url, slot: slot.id, key: trait.key });
  }

  return layers;
}
