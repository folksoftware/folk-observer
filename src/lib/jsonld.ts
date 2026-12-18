import { absoluteUrl, SITE_NAME } from "./seo";

export type Crumb = { name: string; path: string };

/**
 * Mirrors the on-page `<Breadcrumbs>` trail. Search engines only render a
 * breadcrumb rich result when the markup matches what the visitor sees, so the
 * two should be built from the same crumbs.
 */
export function breadcrumbList(trail: Crumb[]): Record<string, unknown> {
  const items = [{ name: SITE_NAME, path: "/" }, ...trail];

  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}
