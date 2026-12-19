import { OG_CONTENT_TYPE, OG_SIZE, OgSiteCard, ogResponse } from "@/lib/og";
import { SITE_NAME } from "@/lib/seo";

const SLOGAN = "daily active accounts, from public records on atmosphere";

export const alt = `${SITE_NAME}: ${SLOGAN}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogResponse(<OgSiteCard subtitle={SLOGAN} />);
}
