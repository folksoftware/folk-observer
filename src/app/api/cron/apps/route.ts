import { revalidateTag } from "next/cache";
import { collectApps } from "@/lib/apps/collect";
import { USAGE_TAG } from "@/lib/apps/usage";

// A normal day is ~200 UFOs requests; a new app adds 180 more per namespace.
export const maxDuration = 300;

/** Run daily by the Vercel schedule in vercel.json, which sends CRON_SECRET. */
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
