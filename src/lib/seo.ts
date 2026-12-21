/**
 * One source of truth for anything that ends up in a `<head>`, a sitemap, or an
 * OG card. Keeping the strings here stops the same description drifting between
 * `metadata`, `sitemap.ts`, and the generated images.
 */

export const SITE_NAME = "folk.observer";

export const SITE_TAGLINE = "an observer for FOLK atproto records";

export const SITE_LEDE = "Look, don't touch. Every record here lives in someone else's repo.";

/** The same invitation, with none of the protocol in it. */
export const SITE_LEDE_ARTIST = "Type a handle and meet the player behind it — face, name, badges.";

export const SITE_DESCRIPTION =
  "Read FOLK records straight from the atproto repos that hold them. Resolve a handle, DID, or at:// URI and inspect every collection, record, and identity behind it.";

export const APPS_TITLE = "atmosphere apps";

export const APPS_DESCRIPTION =
  "Weekly and monthly active accounts of every Atmosphere app that writes its own records, counted from public atproto repos.";

export const ACTIVITY_TITLE = "app activity";

/** Also the records table's lede. */
export const ACTIVITY_DESCRIPTION =
  "Records Atmosphere apps write: per day, per account, and per collection.";

/**
 * Absolute origin, no trailing slash. Vercel exposes the production domain to
 * preview deployments too, so previews advertise canonical URLs that point at
 * production instead of at a throwaway `*.vercel.app` host.
 */
export const SITE_URL = (() => {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;

  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }

  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;

  if (production) {
    return `https://${production.replace(/\/+$/, "")}`;
  }

  return "https://folk.observer";
})();

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

/** Trim to a whole word, because crawlers show the cut and readers notice it. */
export function truncate(value: string, max = 155): string {
  const text = value.replace(/\s+/g, " ").trim();

  if (text.length <= max) {
    return text;
  }

  const clipped = text.slice(0, max - 1);
  const boundary = clipped.lastIndexOf(" ");

  return `${(boundary > max * 0.6 ? clipped.slice(0, boundary) : clipped).trimEnd()}…`;
}

/** `did:plc:ijmfftrkmxdxndel5hbxhzn3` -> `did:plc:ijmfft…hzn3` for card layouts. */
export function shortenDid(did: string, keep = 6): string {
  const suffix = did.split(":").pop() ?? did;

  if (suffix.length <= keep * 2) {
    return did;
  }

  const prefix = did.slice(0, did.length - suffix.length);

  return `${prefix}${suffix.slice(0, keep)}…${suffix.slice(-4)}`;
}

export function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
