import { AppIcon } from "@/components/app-icon";
import { Card } from "@/components/ui/card";
import { Field, Fields } from "@/components/ui/field";
import { TextLink } from "@/components/ui/text-link";
import type { AppDetail } from "@/lib/apps/detail";
import type { UsageApp } from "@/lib/apps/usage";
import { plural } from "@/lib/seo";
import styles from "./app-header.module.css";

/** `github.com/owner/repo`: the host and path, without scheme or `www.`. */
const shortUrl = (url: string) =>
  url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

const bare = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Genre tags, after the ecosystem unless that is just the app's own name. */
const categories = (app: UsageApp, detail: AppDetail) => [
  ...(app.type === "game" ? ["game"] : []),
  ...(detail.category && bare(detail.category) !== bare(app.name)
    ? [detail.category.toLowerCase()]
    : []),
  ...detail.tags.filter((tag) => !(app.type === "game" && tag === "games")),
];

const External = ({ href }: { href: string }) => (
  <TextLink href={href} target="_blank" rel="noreferrer">
    {shortUrl(href)}
  </TextLink>
);

/** The app's at-store listing: icon, name, tagline, then its facts. */
export function AppHeader({
  app,
  detail,
}: {
  app: UsageApp;
  detail: AppDetail;
}) {
  const links = [...(app.url ? [app.url] : []), ...detail.links];
  const category = categories(app, detail);
  return (
    <>
      <header className={styles.title}>
        <AppIcon url={app.icon} size={56} />
        <div className={styles.text}>
          <h1 className={styles.name}>{app.name}</h1>
          {detail.tagline && <p className={styles.tagline}>{detail.tagline}</p>}
        </div>
      </header>
      <Card className={styles.card}>
        <Fields>
          {category.length > 0 && (
            <Field label="category">{category.join(" · ")}</Field>
          )}
          <Field label="rating">
            {detail.reviews > 0 && detail.rating !== null
              ? `${detail.rating.toFixed(1)} / 5 · ${plural(detail.reviews, "review")}`
              : "no reviews"}
          </Field>
          {links.length > 0 && (
            <Field label="links">
              <span className={styles.links}>
                {links.map((href) => (
                  <External key={href} href={href} />
                ))}
              </span>
            </Field>
          )}
          <Field label="namespaces">{app.namespaces.join(" · ")}</Field>
          {detail.listedAt && (
            <Field label="listed since">{detail.listedAt}</Field>
          )}
        </Fields>
      </Card>
    </>
  );
}
