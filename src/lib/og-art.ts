import sharp from "sharp";

/**
 * Satori has no image decoders of its own: it inlines the bytes and leaves
 * rasterising to resvg, which handles PNG, JPEG and GIF only. A WebP blob makes
 * a data URI throw outright, and a remote URL fail *silently* — the card still
 * renders, just with a hole where the art was. atproto blobs are commonly WebP,
 * so everything is normalised to PNG here rather than trusted to pass through.
 *
 * The bytes come from an arbitrary PDS, so this is also the trust boundary:
 * bounded time, bounded size, and a decode that treats the declared mimeType as
 * a hint rather than a fact.
 */

const ART_PX = 300;
const MAX_BYTES = 4 * 1024 * 1024;
const TIMEOUT_MS = 5_000;
const REVALIDATE = 3600;

export async function loadOgArt(url: string | null): Promise<string | null> {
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

    const png = await sharp(bytes)
      .resize(ART_PX, ART_PX, { fit: "inside", withoutEnlargement: true })
      .png()
      .toBuffer();

    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    // A badge whose art will not load costs the card its art, not its render.
    return null;
  }
}
