/**
 * One source of truth for anything that ends up in a `<head>`, a sitemap, or an
 * OG card. Keeping the strings here stops the same description drifting between
 * `metadata`, `sitemap.ts`, and the generated images.
 */

export const SITE_NAME = "folk.observer";

/** What the site is; also the home page's title. */
export const SITE_TAGLINE = "Analytics for Atmosphere apps on atproto";

export const SITE_DESCRIPTION =
  "Analytics for Atmosphere apps: weekly and monthly active accounts, growth and records written, counted from public atproto data and updated daily.";

export const ACTIVITY_TITLE = "Records written by Atmosphere apps";

/** Also the records table's lede. */
export const ACTIVITY_DESCRIPTION =
  "Records Atmosphere apps write: per day, per account, and per collection.";

/** The FOLK half of the site: /folk, its search and its players. */
export const FOLK_TITLE = "FOLK records and players on atproto";

export const FOLK_DESCRIPTION =
  "Browse FOLK records in the atproto repos that hold them. Look up a handle, DID or at:// URI to see its collections, records and identity.";

export const FOLK_LEDE = "Look, don't touch. Every record here lives in someone else's repo.";

/** The same invitation, with none of the protocol in it. */
export const FOLK_LEDE_ARTIST = "Type a handle and meet the player behind it: face, name, badges.";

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
