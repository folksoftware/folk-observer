import { notFound } from "next/navigation";
import { AppActivity } from "@/components/app-activity";
import { activityMetadata } from "@/lib/apps/metadata";
import { pagesFor, parseActivityQuery } from "@/lib/apps/range";
import { getUsage, lastDay } from "@/lib/apps/usage";
import { getActivity, sortedApps } from "@/lib/apps/writes";

export const metadata = activityMetadata;

export default async function ActivityPage({ searchParams }: PageProps<"/apps/activity">) {
  const { range, sort, page } = parseActivityQuery(await searchParams);
  const activity = await getActivity(range, lastDay(await getUsage()));
  const apps = sortedApps(activity, sort);

  if (page > Math.max(pagesFor(apps.length), 1)) {
    notFound();
  }

  return <AppActivity apps={apps} days={activity.days} range={range} sort={sort} page={page} />;
}
