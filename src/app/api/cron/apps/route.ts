import { revalidateTag } from "next/cache";
import { collectApps } from "@/lib/apps/collect";
import { USAGE_TAG } from "@/lib/apps/usage";

// A normal day is ~1,500 UFOs requests: a day and 3 windows per namespace, and one
// check per domain a listing without a namespace may own. A new app adds 186 more
// per namespace (180 days, 6 windows).
export const maxDuration = 300;

/**
 * Run by the Vercel schedules in vercel.json, which send CRON_SECRET. The second
 * run of a day fetches only what the first missed, while Jetstream still has it.
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    throw new Error("CRON_SECRET is not set");
  }

  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("unauthorized", { status: 401 });
  }

  const summary = await collectApps();

  revalidateTag(USAGE_TAG, "max");

  return Response.json(summary);
}
