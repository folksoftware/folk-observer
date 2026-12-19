const BSKY_CDN = /^https:\/\/cdn\.bsky\.app\/img\/[^/]+\//;

/**
 * at-store icons are Bluesky CDN `feed_fullsize` images (up to 200 KB);
 * the `avatar_thumbnail` preset serves the same blob as a 128px square.
 */
export const iconThumbnail = (url: string) =>
  url.replace(BSKY_CDN, "https://cdn.bsky.app/img/avatar_thumbnail/");
