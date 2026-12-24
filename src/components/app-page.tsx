import { AppDashboard } from "@/components/app-dashboard";
import { AppHeader } from "@/components/app-header";
import { AppStats } from "@/components/app-stats";
import { RepoView } from "@/components/repo-view";
import { SiteHeader } from "@/components/site-header";
import { ErrorMessage } from "@/components/ui/message";
import { PageShell } from "@/components/ui/page-shell";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { getAppDetail } from "@/lib/apps/detail";
import { APP_TABS, type AppTab, appHref, DEFAULT_RANGE } from "@/lib/apps/range";
import { lastDay, type Usage, type UsageApp } from "@/lib/apps/usage";
import { getActivity } from "@/lib/apps/writes";
import { loadIdentity, loadRepo } from "@/lib/atproto/cached";
import { failureMessage } from "@/lib/atproto/resolve";

/** The app's own repo, as /at/<handle> shows it. */
async function AppRepo({ handle }: { handle: string }) {
  try {
    const identity = await loadIdentity(handle);
    const repo = await loadRepo(identity.pds, identity.did);

    return <RepoView actor={handle} identity={identity} collections={repo.collections} />;
  } catch (error) {
    return <ErrorMessage>{failureMessage(error)}</ErrorMessage>;
  }
}

/** One app: its listing, then the dashboard or, with an account, its repo. */
export async function AppPage({ usage, app, tab }: { usage: Usage; app: UsageApp; tab: AppTab }) {
  const [detail, activity] = await Promise.all([
    getAppDetail(app.uri),
    getActivity(DEFAULT_RANGE, lastDay(usage)),
  ]);
  const writes = activity.apps.find((a) => a.uri === app.uri);
  const { followers } = detail;

  return (
    <PageShell wide>
      <SiteHeader homeHref="/">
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
      <AppHeader app={app} detail={detail}>
        <AppStats usage={usage} app={app} writes={writes} followers={followers} />
      </AppHeader>
      {tab === "repo" && app.handle ? (
        <AppRepo handle={app.handle} />
      ) : (
        <AppDashboard usage={usage} app={app} writes={writes} followers={followers} />
      )}
    </PageShell>
  );
}
