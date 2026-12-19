import sharp, { type Sharp } from "sharp";

/**
 * Satori has no image decoders of its own: it inlines the bytes and leaves
 * rasterising to resvg, which handles PNG, JPEG and GIF only. A WebP blob makes
 * a data URI throw outright, and a remote URL fail *silently* - the card still
 * renders, just with a hole where the art was. atproto blobs are commonly WebP,
 * so everything is re-encoded here rather than trusted to pass through.
 *
 * The bytes come from an arbitrary PDS, so this is also the trust boundary:
 * bounded time, bounded size, and a decode that treats the declared mimeType as
 * a hint rather than a fact.
 */

const ART_PX = 300;
const MAX_BYTES = 4 * 1024 * 1024;
const TIMEOUT_MS = 5_000;
const REVALIDATE = 3600;

// The favicon's shape, as `--icon-squircle` in globals.css.
const SQUIRCLE = "M0,50 C0,8.83 8.83,0 50,0 S100,8.83 100,50 91.17,100 50,100 0,91.17 0,50";

/**
 * Fetches an image and runs `shape` over it (size, mask, format), as a data
 * URI; null when it will not load.
 */
export async function loadOgImage(
  url: string | null,
  shape: (image: Sharp) => Sharp,
): Promise<string | null> {
  if (!url) {
    return null;
  }

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: REVALIDATE },
    });

    if (!response.ok) {
      return null;
    }

    // Checked before reading and again after: the header is a claim, the
    // buffer is the fact, and a card is not worth an unbounded allocation.
    const declared = Number(response.headers.get("content-length"));

    if (Number.isFinite(declared) && declared > MAX_BYTES) {
      return null;
    }

    const bytes = Buffer.from(await response.arrayBuffer());

    if (bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) {
      return null;
    }

    const { data, info } = await shape(sharp(bytes)).toBuffer({ resolveWithObject: true });

    return `data:image/${info.format};base64,${data.toString("base64")}`;
  } catch {
    // Art that will not load costs the card its art, not its render.
    return null;
  }
}

/** Art for `OgCard`: within 300px, PNG. */
export const loadOgArt = (url: string | null) =>
  loadOgImage(url, (image) =>
    image.resize(ART_PX, ART_PX, { fit: "inside", withoutEnlargement: true }).png(),
  );

/** `px` square, cut to the favicon's squircle; PNG. */
export const squircle = (px: number) => (image: Sharp) =>
  image
    .resize(px, px, { fit: "cover" })
    .composite([
      {
        input: Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${SQUIRCLE}"/></svg>`,
        ),
        blend: "dest-in",
      },
    ])
    .png();
