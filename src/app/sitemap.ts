import type { MetadataRoute } from "next";
import { getFolkLexicons, getFolkRepos } from "@/lib/folk";
import { collectionHref, repoHref } from "@/lib/links";
import { absoluteUrl } from "@/lib/seo";

/**
 * Only FOLK repos and their FOLK collections. The observer can render any repo
 * on the network, which is an unbounded URL space - offering all of it to a
 * crawler would be a crawl-budget sink and a pile of duplicate content mirrored
 * from other apps. Individual records are left to be discovered by following
 * links from the collection pages.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const home: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/"),
      lastModified: now,
      changeFrequency: "hourly",
      priority: 1,
    },
  ];

  const { lexicons } = await getFolkLexicons().catch(() => ({ lexicons: [] }));
  const repos = await getFolkRepos(lexicons).catch(() => []);

  const entries = repos.flatMap((repo) => {
    // Prefer the handle: it is what the canonical tag on the page points at.
    const actor = repo.handleVerified && repo.handle ? repo.handle : repo.did;
    return [
      {
        url: absoluteUrl(repoHref(actor)),
        lastModified: now,
        changeFrequency: "daily" as const,
        priority: 0.8,
      },
      ...repo.collections.map((nsid) => ({
        url: absoluteUrl(collectionHref(actor, nsid)),
        lastModified: now,
        changeFrequency: "daily" as const,
        priority: 0.6,
      })),
    ];
  });

  return [...home, ...entries];
}
