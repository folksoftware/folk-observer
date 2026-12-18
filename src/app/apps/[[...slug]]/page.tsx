import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { AppPage } from "@/components/app-page";
import { AppsRanking } from "@/components/apps-ranking";
import { getAppDetail } from "@/lib/apps/detail";
import {
  appHref,
  appsHref,
  appsPages,
  appsSlug,
  DEFAULT_RANGE,
  parseAppSlug,
  parseAppsSlug,
  rangeLabel,
} from "@/lib/apps/range";
import { getUsage, pageCount } from "@/lib/apps/usage";
import { canonicalActor, loadIdentity } from "@/lib/atproto/cached";
import { repoHref } from "@/lib/links";
import { APPS_DESCRIPTION, APPS_TITLE, truncate } from "@/lib/seo";

// /apps, /apps/page/N, /apps/7d, /apps/7d/page/N, ...: built ahead of time and
// rebuilt after each collector run. Pages added since the build, and app pages
// (/apps/so.sprk, /apps/so.sprk/repo), render on demand: building ~200 app
// pages would cost ~1000 UFOs requests per deploy.
export async function generateStaticParams() {
  return appsPages(pageCount(await getUsage())).map((p) => ({
    slug: appsSlug(p),
  }));
}

async function parse(params: PageProps<"/apps/[[...slug]]">["params"]) {
  const [{ slug }, usage] = await Promise.all([params, getUsage()]);
  const ranking = parseAppsSlug(slug, pageCount(usage));
  if (ranking) return { kind: "ranking" as const, ...ranking, usage };
  const app = parseAppSlug(slug, usage.apps);
  if (!app) return undefined;
  const href = appHref(app.app, app.tab);
  // Another of the app's namespaces: send it to the one the page lives at.
  if (href !== ["/apps", ...(slug ?? [])].join("/")) permanentRedirect(href);
  return { kind: "app" as const, ...app, usage };
}

const OG_IMAGE = "/apps/opengraph-image";

export async function generateMetadata({
  params,
}: PageProps<"/apps/[[...slug]]">): Promise<Metadata> {
  const parsed = await parse(params);
  if (!parsed) return {};

  if (parsed.kind === "app") {
    const { app, tab } = parsed;
    const { tagline } = await getAppDetail(app.uri);
    const title = `${app.name}${tab === "repo" ? " repo" : ""} - ${APPS_TITLE}`;
    const description = truncate(
      `Daily active accounts, followers and recent records of ${app.name}${tagline ? `: ${tagline}` : "."}`,
    );
    // The repo tab mirrors /at/<handle>, which stays the page to index.
    const identity =
      tab === "repo" && app.handle
        ? await loadIdentity(app.handle).catch(() => null)
        : null;
    const url =
      tab === "repo" && app.handle
        ? repoHref(identity ? canonicalActor(identity) : app.handle)
        : appHref(app);
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: {
        type: "website",
        url,
        title,
        description,
        images: [OG_IMAGE],
      },
    };
  }

  const { range, page } = parsed;
  const title = [
    APPS_TITLE,
    range === DEFAULT_RANGE ? null : rangeLabel(range),
    page === 1 ? null : `page ${page}`,
  ]
    .filter(Boolean)
    .join(", ");
  const url = appsHref(range, page);
  return {
    title,
    description: APPS_DESCRIPTION,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title,
      description: APPS_DESCRIPTION,
      // Setting openGraph here drops the card inherited from /apps, so name it.
      images: [OG_IMAGE],
    },
  };
}

export default async function AppsPage({
  params,
}: PageProps<"/apps/[[...slug]]">) {
  const parsed = await parse(params);
  if (!parsed) notFound();
  if (parsed.kind === "app") return <AppPage {...parsed} />;
  return <AppsRanking {...parsed} />;
}
