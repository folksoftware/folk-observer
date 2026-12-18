import { getUsage } from "@/lib/apps/usage";

// Built once, then rebuilt on the next request after the collector revalidates.
export const dynamic = "force-static";

/** The /apps ranking data as JSON (`Usage` in src/lib/apps/usage.ts). */
export async function GET() {
  return Response.json(await getUsage());
}
