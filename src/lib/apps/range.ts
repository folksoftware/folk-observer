/** Ranges, paging and URLs of /apps: the two landing tables and each app's page. */

export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];
export const DEFAULT_RANGE: Range = 30;
export const LONGEST_RANGE = Math.max(...RANGES) as Range;
export const rangeLabel = (range: Range) => `${range}d`;

const ACTIVE_LABELS: Record<Range, string> = { 7: "wau", 30: "mau", 90: "90d" };

/** The name of a range's distinct active accounts: wau, mau, 90d. */
export const activeLabel = (range: Range) => ACTIVE_LABELS[range];

/** Columns the ranking sorts by; each is its URL segment, bar the default. */
const RANKING_SORTS = ["accounts", "change", "days"] as const;

export type RankingSort = (typeof RANKING_SORTS)[number];
export const DEFAULT_RANKING_SORT: RankingSort = "accounts";

export type AppsPage = { range: Range; sort: RankingSort; page: number };

const APPS_PAGE_SIZE = 20;
const MAX_PAGES = 10;

/** Pages for `count` apps; the tables stop at `MAX_PAGES`. */
export const pagesFor = (count: number) => Math.min(Math.ceil(count / APPS_PAGE_SIZE), MAX_PAGES);

/** The items on `page` (from 1), and the index of its first. */
export function onPage<T>(items: T[], page: number) {
  const offset = (page - 1) * APPS_PAGE_SIZE;

  return { offset, items: items.slice(offset, offset + APPS_PAGE_SIZE) };
}

/**
 * The default sort and range's first page is the site's home page. The rest
 * live under /apps: /apps/page/2, /apps/7d, /apps/change/7d/page/2.
 */
export function appsHref(range: Range, sort = DEFAULT_RANKING_SORT, page = 1): string {
  const segments = [
    ...(sort === DEFAULT_RANKING_SORT ? [] : [sort]),
    ...(range === DEFAULT_RANGE ? [] : [rangeLabel(range)]),
    ...(page === 1 ? [] : ["page", page]),
  ];

  return segments.length > 0 ? `/apps/${segments.join("/")}` : "/";
}

/** The path a slug of the /apps catch-all route names. */
export const slugPath = (slug: string[] = []) => ["/apps", ...slug].join("/");

/** Every ranking page: pages 1..pageCount of each sort and range. */
export const appsPages = (pageCount: number): AppsPage[] =>
  RANKING_SORTS.flatMap((sort) =>
    RANGES.flatMap((range) =>
      Array.from({ length: pageCount }, (_, i) => ({ range, sort, page: i + 1 })),
    ),
  );

/** Ranking pages under /apps, as route segments for `generateStaticParams`. */
export const appsSlugs = (pageCount: number) =>
  appsPages(pageCount)
    .map(({ range, sort, page }) => appsHref(range, sort, page))
    .filter((href) => href !== "/")
    .map((href) => href.split("/").slice(2));

const SORTS = ["writes", "accounts", "intensity"] as const;

export type Sort = (typeof SORTS)[number];
const DEFAULT_SORT: Sort = "writes";

/** The activity page; defaults stay out of the query. */
export function activityHref(range: Range, sort = DEFAULT_SORT, page = 1): string {
  const query = new URLSearchParams();

  if (range !== DEFAULT_RANGE) {
    query.set("range", String(range));
  }

  if (sort !== DEFAULT_SORT) {
    query.set("sort", sort);
  }

  if (page > 1) {
    query.set("page", String(page));
  }

  return query.size > 0 ? `/apps/activity?${query}` : "/apps/activity";
}

/** Range, sort and page of the activity page; unknown values fall back to the defaults. */
export const parseActivityQuery = (query: Record<string, string | string[] | undefined>) => ({
  range: RANGES.find((r) => String(r) === query.range) ?? DEFAULT_RANGE,
  sort: SORTS.find((s) => s === query.sort) ?? DEFAULT_SORT,
  page: typeof query.page === "string" && /^[1-9]\d*$/.test(query.page) ? Number(query.page) : 1,
});

/** The landing page's tables: active accounts (the ranking) and records written (activity). */
export const TABLES = ["accounts", "records"] as const;
export type AppsTable = (typeof TABLES)[number];

/** A table's first page over `range`. */
export const tableHref = (table: AppsTable, range: Range) =>
  table === "accounts" ? appsHref(range) : activityHref(range);

export type AppTab = "dashboard" | "repo";

/**
 * An app's page, keyed by its first namespace: dots keep it clear of `7d`
 * and `page`. The dashboard has no segment of its own, only its range, bar the
 * default; the repo tab has no range.
 */
export function appHref(
  app: { namespaces: string[] },
  range: Range = DEFAULT_RANGE,
  tab: AppTab = "dashboard",
): string {
  const base = `/apps/${app.namespaces[0]}`;

  if (tab === "repo") {
    return `${base}/repo`;
  }

  return range === DEFAULT_RANGE ? base : `${base}/${rangeLabel(range)}`;
}

/**
 * The app, range and tab a slug names. Any of an app's namespaces matches, so callers
 * redirect when `appHref` differs; the repo tab needs the app's own account.
 */
export function parseAppSlug<T extends { namespaces: string[]; handle: string | null }>(
  slug: string[] = [],
  apps: T[],
): { app: T; range: Range; tab: AppTab } | undefined {
  const [namespace, view, ...rest] = slug;
  const app = namespace ? apps.find((a) => a.namespaces.includes(namespace)) : undefined;

  if (!app || rest.length > 0) {
    return undefined;
  }

  if (view === "repo") {
    return app.handle ? { app, range: DEFAULT_RANGE, tab: "repo" } : undefined;
  }

  // The default range too: its href has no segment, so callers redirect it.
  const range = view === undefined ? DEFAULT_RANGE : RANGES.find((r) => rangeLabel(r) === view);

  return range && { app, range, tab: "dashboard" };
}

/** The page a slug names, if `appsHref` produces it. */
export function parseAppsSlug(slug: string[] = [], pageCount: number): AppsPage | undefined {
  const path = slugPath(slug);

  return appsPages(pageCount).find(({ range, sort, page }) => appsHref(range, sort, page) === path);
}
