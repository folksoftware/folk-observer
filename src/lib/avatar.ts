import { blobCid, blobUrl } from "./atproto/repo";

const ART_BASE = "https://folk.lol/avatar";

export type Layer =
  | { kind: "color"; color: string; slot: string; key: string }
  | { kind: "image"; url: string; slot: string; key: string };

/** Image slots, in the order they stack over the background. */
type ImageSlot =
  | "skin"
  | "eyes"
  | "hair"
  | "lips"
  | "shirt"
  | "outerwear"
  | "extra";

const BACKGROUND_COLORS: Record<string, string> = {
  "grass-green": "#a1e770",
  red: "#ff6b55",
  yellow: "#f7ce01",
  pink: "#ffacc8",
  "orange-dark": "#fe9347",
  "blue-sky": "#00a8ff",
  "blue-sky-night": "#5b87ff",
  "orbs-light": "#a875cd",
  "grey-arena-light": "#8eb4d6",
  "dark-green": "#50bc65",
  "egg-dark": "#ffd99e",
  black: "#1b3937",
};

const keys = (prefix: string, count: number): string[] =>
  Array.from(
    { length: count },
    (_, i) => `${prefix}_${String(i + 1).padStart(2, "0")}`,
  );

/** One entry per asset the game serves under `/avatar/<slot>`. */
const TRAITS: Record<ImageSlot, string[]> = {
  skin: keys("skin", 16),
  eyes: keys("eyes", 22),
  hair: keys("hair", 25),
  lips: keys("lips", 22),
  shirt: keys("shirt", 16),
  outerwear: keys("jacket", 8),
  extra: keys("items", 16),
};

export const DEFAULT_AVATAR: Record<string, string> = {
  background: "grass-green",
  skin: "skin_01",
  hair: "hair_04",
  eyes: "eyes_01",
  lips: "lips_01",
  shirt: "shirt_01",
  outerwear: "jacket_01",
  extra: "items_01",
};

/** Drawn between the skin and everything above it. */
const BASE_BODY = `${ART_BASE}/avatar.webp`;

const ABOVE: ImageSlot[] = [
  "eyes",
  "hair",
  "lips",
  "shirt",
  "outerwear",
  "extra",
];

/**
 * Newer profiles store the avatar as a single pre-composited blob instead of a
 * map of trait keys. Both shapes are live in the wild, so the shape of `avatar`
 * - not the record's age - decides which renderer applies.
 */
export function avatarBlobUrl(
  avatar: unknown,
  owner: { pds: string; did: string },
): string | null {
  const cid = blobCid(avatar);
  return cid ? blobUrl(owner.pds, owner.did, cid) : null;
}

/**
 * Resolve chosen trait keys into an ordered list of layers, bottom first.
 * Values come from arbitrary repos, so an absent or unknown key falls back to
 * the default rather than pointing an `img` at a 404.
 */
export function buildDrawPlan(chosen?: Record<string, unknown>): Layer[] {
  const pick = (slot: ImageSlot): string => {
    const want = chosen?.[slot];
    return typeof want === "string" && TRAITS[slot].includes(want)
      ? want
      : (DEFAULT_AVATAR[slot] as string);
  };

  const layer = (slot: ImageSlot): Layer => {
    const key = pick(slot);
    return { kind: "image", url: `${ART_BASE}/${slot}/${key}.webp`, slot, key };
  };

  const wantBackground = chosen?.background;
  const background =
    typeof wantBackground === "string" && BACKGROUND_COLORS[wantBackground]
      ? wantBackground
      : (DEFAULT_AVATAR.background as string);

  return [
    {
      kind: "color",
      color: BACKGROUND_COLORS[background] as string,
      slot: "background",
      key: background,
    },
    layer("skin"),
    { kind: "image", url: BASE_BODY, slot: "base", key: "avatar" },
    ...ABOVE.map(layer),
  ];
}
