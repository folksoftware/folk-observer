import { AppDashboard } from "@/components/app-dashboard";
import { AppHeader } from "@/components/app-header";
import { AppStats } from "@/components/app-stats";
import { RepoView } from "@/components/repo-view";
import { RangeNav } from "@/components/range-nav";
import { SiteHeader } from "@/components/site-header";
import { TangledDashboard } from "@/components/tangled-dashboard";
import { ErrorMessage } from "@/components/ui/message";
import { PageShell } from "@/components/ui/page-shell";
import { getAppDetail } from "@/lib/apps/detail";
import { type AppTab, appHref, type Range } from "@/lib/apps/range";
import { getTangled } from "@/lib/apps/tangled/detail";
import { TANGLED } from "@/lib/apps/tangled/rows";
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
export async function AppPage({
  usage,
  app,
  range,
  tab,
}: {
  usage: Usage;
  app: UsageApp;
  range: Range;
  tab: AppTab;
}) {
  const [detail, activity] = await Promise.all([
    getAppDetail(app.uri),
    getActivity(range, lastDay(usage)),
  ]);
  const writes = activity.apps.find((a) => a.uri === app.uri);
  const { followers } = detail;

  return (
    <PageShell wide>
      <SiteHeader homeHref="/">
        {tab === "dashboard" && <RangeNav range={range} href={(r) => appHref(app, r)} />}
      </SiteHeader>
      <AppHeader app={app} detail={detail}>
        <AppStats usage={usage} app={app} range={range} writes={writes} followers={followers} />
      </AppHeader>
      {tab === "repo" && app.handle ? (
        <AppRepo handle={app.handle} />
      ) : app.namespaces.includes(TANGLED) ? (
        <TangledDashboard detail={await getTangled(lastDay(usage), range)} />
      ) : (
        <AppDashboard usage={usage} app={app} range={range} writes={writes} followers={followers} />
      )}
    </PageShell>
  );
}
