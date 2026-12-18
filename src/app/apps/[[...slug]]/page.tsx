import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { AppPage } from "@/components/app-page";
import { AppsRanking } from "@/components/apps-ranking";
import { appMetadata, rankingMetadata } from "@/lib/apps/metadata";
import { appHref, appsSlugs, parseAppSlug, parseAppsSlug } from "@/lib/apps/range";
import { getUsage, pageCount } from "@/lib/apps/usage";

// /apps/page/N, /apps/7d, /apps/7d/page/N, ... (the first page is `/`): built
// ahead of time and rebuilt after each collector run. Pages added since the
// build, and app pages (/apps/so.sprk, /apps/so.sprk/repo), render on demand:
// building ~200 app pages would cost ~1000 UFOs requests per deploy.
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

  const href = appHref(app.app, app.tab);

  // Another of the app's namespaces: send it to the one the page lives at.
  if (href !== ["/apps", ...(slug ?? [])].join("/")) {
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

  return parsed.kind === "app"
    ? appMetadata(parsed.app, parsed.tab)
    : rankingMetadata(parsed.range, parsed.page);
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
