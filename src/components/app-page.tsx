import Link from "next/link";
import { AppDashboard } from "@/components/app-dashboard";
import { AppHeader } from "@/components/app-header";
import { RepoView } from "@/components/repo-view";
import { SiteHeader } from "@/components/site-header";
import { ErrorMessage } from "@/components/ui/message";
import { PageShell } from "@/components/ui/page-shell";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { getAppDetail } from "@/lib/apps/detail";
import {
  APP_TABS,
  type AppTab,
  appHref,
  appsHref,
  DEFAULT_RANGE,
} from "@/lib/apps/range";
import type { Usage, UsageApp } from "@/lib/apps/usage";
import { loadIdentity, loadRepo } from "@/lib/atproto/cached";
import { AtprotoError } from "@/lib/atproto/resolve";
import { APPS_TITLE } from "@/lib/seo";

/** The app's own repo, as /at/<handle> shows it. */
async function AppRepo({ handle }: { handle: string }) {
  try {
    const identity = await loadIdentity(handle);
    const repo = await loadRepo(identity.pds, identity.did);
    return (
      <RepoView
        actor={handle}
        identity={identity}
        collections={repo.collections}
      />
    );
  } catch (error) {
    return (
      <ErrorMessage>
        {error instanceof AtprotoError ? error.message : "Unexpected failure"}
      </ErrorMessage>
    );
  }
}

/** One app: its listing, then the dashboard or, with an account, its repo. */
export async function AppPage({
  usage,
  app,
  tab,
}: {
  usage: Usage;
  app: UsageApp;
  tab: AppTab;
}) {
  const detail = await getAppDetail(app.uri);
  return (
    <PageShell wide>
      <SiteHeader
        homeHref="/"
        lede={<Link href={appsHref(DEFAULT_RANGE)}>← {APPS_TITLE}</Link>}
      >
        {app.handle && (
          <SegmentedNav
            label="app view"
            links={APP_TABS.map((t) => ({
              href: appHref(app, t),
              label: t,
              current: t === tab,
            }))}
          />
        )}
      </SiteHeader>
      <AppHeader app={app} detail={detail} />
      {tab === "repo" && app.handle ? (
        <AppRepo handle={app.handle} />
      ) : (
        <AppDashboard usage={usage} app={app} detail={detail} />
      )}
    </PageShell>
  );
}
