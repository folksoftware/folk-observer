/** Ranges and URLs of /apps: the ranking and each app's page. */

export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];
export const DEFAULT_RANGE: Range = 30;
export const rangeLabel = (range: Range) => `${range}d`;

export type AppsPage = { range: Range; page: number };

/** The default range lives at /apps; the others at /apps/7d and /apps/90d. */
export function appsHref(range: Range, page = 1): string {
  const base = range === DEFAULT_RANGE ? "/apps" : `/apps/${rangeLabel(range)}`;
  return page === 1 ? base : `${base}/page/${page}`;
}

/** Every ranking page: pages 1..pageCount of each range. */
export const appsPages = (pageCount: number): AppsPage[] =>
  RANGES.flatMap((range) =>
    Array.from({ length: pageCount }, (_, i) => ({ range, page: i + 1 })),
  );

/** Route segments under /apps of a page, for `generateStaticParams`. */
export const appsSlug = ({ range, page }: AppsPage) =>
  appsHref(range, page).split("/").slice(2);

export const APP_TABS = ["dashboard", "repo"] as const;
export type AppTab = (typeof APP_TABS)[number];

/**
 * An app's page, keyed by its first namespace: dots keep it clear of `7d`
 * and `page`. The dashboard has no segment of its own.
 */
export function appHref(
  app: { namespaces: string[] },
  tab: AppTab = "dashboard",
): string {
  const base = `/apps/${app.namespaces[0]}`;
  return tab === "dashboard" ? base : `${base}/${tab}`;
}

/**
 * The app and tab a slug names. Any of an app's namespaces matches, so callers
 * redirect when `appHref` differs; the repo tab needs the app's own account.
 */
export function parseAppSlug<
  T extends { namespaces: string[]; handle: string | null },
>(slug: string[] = [], apps: T[]): { app: T; tab: AppTab } | undefined {
  const [namespace, tab = "dashboard", ...rest] = slug;
  const app = apps.find((a) => namespace && a.namespaces.includes(namespace));
  if (!app || rest.length > 0) return undefined;
  if (tab === "dashboard" && slug.length === 1) return { app, tab };
  if (tab === "repo" && app.handle) return { app, tab };
  return undefined;
}

/** The page a slug names, if `appsHref` produces it. */
export function parseAppsSlug(
  slug: string[] = [],
  pageCount: number,
): AppsPage | undefined {
  const path = ["/apps", ...slug].join("/");
  return appsPages(pageCount).find(
    ({ range, page }) => appsHref(range, page) === path,
  );
}
