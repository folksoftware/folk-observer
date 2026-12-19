/** Ranges and URLs of /apps: the ranking and each app's page. */

export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];
export const DEFAULT_RANGE: Range = 30;
export const LONGEST_RANGE = Math.max(...RANGES) as Range;
export const rangeLabel = (range: Range) => `${range}d`;

const ACTIVE_LABELS: Record<Range, string> = { 7: "wau", 30: "mau", 90: "90d" };

/** The name of a range's distinct active accounts: wau, mau, 90d. */
export const activeLabel = (range: Range) => ACTIVE_LABELS[range];

export type AppsPage = { range: Range; page: number };

/**
 * The default range's first page is the site's home page. The rest live under
 * /apps: /apps/page/2, /apps/7d, /apps/7d/page/2.
 */
export function appsHref(range: Range, page = 1): string {
  if (range === DEFAULT_RANGE && page === 1) {
    return "/";
  }

  const base = range === DEFAULT_RANGE ? "/apps" : `/apps/${rangeLabel(range)}`;

  return page === 1 ? base : `${base}/page/${page}`;
}

/** The path a slug of the /apps catch-all route names. */
export const slugPath = (slug: string[] = []) => ["/apps", ...slug].join("/");

/** Every ranking page: pages 1..pageCount of each range. */
export const appsPages = (pageCount: number): AppsPage[] =>
  RANGES.flatMap((range) => Array.from({ length: pageCount }, (_, i) => ({ range, page: i + 1 })));

/** Ranking pages under /apps, as route segments for `generateStaticParams`. */
export const appsSlugs = (pageCount: number) =>
  appsPages(pageCount)
    .map(({ range, page }) => appsHref(range, page))
    .filter((href) => href !== "/")
    .map((href) => href.split("/").slice(2));

export const APP_TABS = ["dashboard", "repo"] as const;
export type AppTab = (typeof APP_TABS)[number];

/**
 * An app's page, keyed by its first namespace: dots keep it clear of `7d`
 * and `page`. The dashboard has no segment of its own.
 */
export function appHref(app: { namespaces: string[] }, tab: AppTab = "dashboard"): string {
  const base = `/apps/${app.namespaces[0]}`;

  return tab === "dashboard" ? base : `${base}/${tab}`;
}

/**
 * The app and tab a slug names. Any of an app's namespaces matches, so callers
 * redirect when `appHref` differs; the repo tab needs the app's own account.
 */
export function parseAppSlug<T extends { namespaces: string[]; handle: string | null }>(
  slug: string[] = [],
  apps: T[],
): { app: T; tab: AppTab } | undefined {
  const [namespace, tab, ...rest] = slug;
  const app = namespace ? apps.find((a) => a.namespaces.includes(namespace)) : undefined;

  if (!app || rest.length > 0) {
    return undefined;
  }

  if (tab === undefined) {
    return { app, tab: "dashboard" };
  }

  return tab === "repo" && app.handle ? { app, tab } : undefined;
}

/** The page a slug names, if `appsHref` produces it. */
export function parseAppsSlug(slug: string[] = [], pageCount: number): AppsPage | undefined {
  const path = slugPath(slug);

  return appsPages(pageCount).find(({ range, page }) => appsHref(range, page) === path);
}
