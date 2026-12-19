import { getAppDetail } from "@/lib/apps/detail";
import { iconThumbnail } from "@/lib/apps/icon";
import { AppOgCard, ICON_PX } from "@/lib/apps/og-card";
import { getUsage } from "@/lib/apps/usage";
import { BG, OG_SIZE, ogResponse } from "@/lib/og";
import { loadOgImage, squircle } from "@/lib/og-art";

// Not an `opengraph-image` file: app pages live in the /apps catch-all, which
// cannot hold one. Cached until the collector revalidates `apps-usage`.
export const dynamic = "force-static";

export async function GET(_request: Request, { params }: RouteContext<"/og/apps/[namespace]">) {
  const [{ namespace }, usage] = await Promise.all([params, getUsage()]);
  const app = usage.apps.find((a) => a.namespaces.includes(namespace));

  if (!app) {
    return new Response("not found", { status: 404 });
  }

  const detail = await getAppDetail(app.uri);
  const [hero, icon] = await Promise.all([
    loadOgImage(detail.hero, (image) =>
      image
        .resize(OG_SIZE.width, OG_SIZE.height, { fit: "cover" })
        .flatten({ background: BG })
        .jpeg({ quality: 85 }),
    ),
    loadOgImage(app.icon && iconThumbnail(app.icon), squircle(ICON_PX)),
  ]);

  return ogResponse(<AppOgCard app={app} tagline={detail.tagline} hero={hero} icon={icon} />);
}
