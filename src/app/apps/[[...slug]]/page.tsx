import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { AppPage } from "@/components/app-page";
import { AppsRanking } from "@/components/apps-ranking";
import { appMetadata, rankingMetadata } from "@/lib/apps/metadata";
import { appHref, appsSlugs, parseAppSlug, parseAppsSlug, slugPath } from "@/lib/apps/range";
import { getUsage, pageCount } from "@/lib/apps/usage";

// /apps/page/N, /apps/7d, /apps/change/7d/page/N, ... (the first page is `/`): built
// ahead of time and rebuilt after each collector run. Pages added since the
// build, and app pages (/apps/so.sprk, /apps/so.sprk/7d, /apps/so.sprk/repo), render on demand.
export async function generateStaticParams() {
  return appsSlugs(pageCount(await getUsage())).map((slug) => ({ slug }));
}

async function parse(params: PageProps<"/apps/[[...slug]]">["params"]) {
  const [{ slug }, usage] = await Promise.all([params, getUsage()]);
  const ranking = parseAppsSlug(slug, pageCount(usage));

  if (ranking) {
    return { kind: "ranking" as const, ...ranking, usage };
  }

  const app = parseAppSlug(slug, usage.apps);

  if (!app) {
    return undefined;
  }

  const href = appHref(app.app, app.range, app.tab);

  // Another of the app's namespaces, or the default range spelled out: send it to where the page lives.
  if (href !== slugPath(slug)) {
    permanentRedirect(href);
  }

  return { kind: "app" as const, ...app, usage };
}

export async function generateMetadata({
  params,
}: PageProps<"/apps/[[...slug]]">): Promise<Metadata> {
  const parsed = await parse(params);

  if (!parsed) {
    return {};
  }

  return parsed.kind === "app" ? appMetadata(parsed.app, parsed.tab) : rankingMetadata(parsed);
}

export default async function AppsPage({ params }: PageProps<"/apps/[[...slug]]">) {
  const parsed = await parse(params);

  if (!parsed) {
    notFound();
  }

  if (parsed.kind === "app") {
    return <AppPage {...parsed} />;
  }

  return <AppsRanking {...parsed} />;
}
