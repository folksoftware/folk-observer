import type { MetadataRoute } from "next";
import {
  appHref,
  appsHref,
  appsPages,
  DEFAULT_RANGE,
  DEFAULT_RANKING_SORT,
} from "@/lib/apps/range";
import { getUsage, pageCount } from "@/lib/apps/usage";
import { canonicalActor } from "@/lib/atproto/cached";
import { getFolkLexicons, getFolkRepos } from "@/lib/folk";
import { collectionHref, playerHref, repoHref } from "@/lib/links";
import { folkHref } from "@/lib/mode";
import { PROFILE_COLLECTION } from "@/lib/player";
import { absoluteUrl } from "@/lib/seo";

/**
 * The apps ranking and app dashboards, then only FOLK repos and their FOLK
 * collections. The observer can render any repo
 * on the network, which is an unbounded URL space - offering all of it to a
 * crawler would be a crawl-budget sink and a pile of duplicate content mirrored
 * from other apps. Individual records are left to be discovered by following
 * links from the collection pages.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const folk: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl(folkHref("nerd")),
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.9,
    },
  ];

  const usage = await getUsage();
  const lastDay = new Date((usage.days.at(-1) as number) * 1000);
  const apps: MetadataRoute.Sitemap = [
    // The default range's first page is the home page.
    ...appsPages(pageCount(usage))
      .filter(({ sort }) => sort === DEFAULT_RANKING_SORT)
      .map(({ range, sort, page }) => ({
        url: absoluteUrl(appsHref(range, sort, page)),
        lastModified: lastDay,
        changeFrequency: "daily" as const,
        priority: range === DEFAULT_RANGE && page === 1 ? 1 : 0.5,
      })),
    // Dashboards only: each repo tab points its canonical at /at/<handle>.
    ...usage.apps.map((app) => ({
      url: absoluteUrl(appHref(app)),
      lastModified: lastDay,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
  ];

  const { lexicons } = await getFolkLexicons().catch(() => ({ lexicons: [] }));
  const repos = await getFolkRepos(lexicons).catch(() => []);

  const entries = repos.flatMap((repo) => {
    // What the canonical tag on the page points at.
    const actor = canonicalActor(repo);

    return [
      {
        url: absoluteUrl(repoHref(actor)),
        lastModified: now,
        changeFrequency: "daily" as const,
        priority: 0.8,
      },
      // The artist view of the same repo, but only where there is a player to
      // show: without a profile record the page is an empty frame.
      ...(repo.collections.includes(PROFILE_COLLECTION)
        ? [
            {
              url: absoluteUrl(playerHref(actor)),
              lastModified: now,
              changeFrequency: "daily" as const,
              priority: 0.8,
            },
          ]
        : []),
      ...repo.collections.map((nsid) => ({
        url: absoluteUrl(collectionHref(actor, nsid)),
        lastModified: now,
        changeFrequency: "daily" as const,
        priority: 0.6,
      })),
    ];
  });

  return [...apps, ...folk, ...entries];
}
