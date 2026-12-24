import { AppIcon } from "@/components/app-icon";
import { TextLink } from "@/components/ui/text-link";
import type { AppDetail } from "@/lib/apps/detail";
import type { UsageApp } from "@/lib/apps/usage";
import styles from "./app-header.module.css";

/** `github.com/owner/repo`: the host and path, without scheme or `www.`. */
const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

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

/** The app's at-store listing: icon, name, tagline, facts; `children` sit opposite. */
export function AppHeader({
  app,
  detail,
  children,
}: {
  app: UsageApp;
  detail: AppDetail;
  children: React.ReactNode;
}) {
  const links = [...(app.url ? [app.url] : []), ...detail.links];
  const category = categories(app, detail);

  return (
    <header className={styles.header}>
      <div className={styles.listing}>
        <AppIcon url={app.icon} size={56} />
        <div className={styles.text}>
          <h1 className={styles.name}>{app.name}</h1>
          {detail.tagline && <p className={styles.tagline}>{detail.tagline}</p>}
          <div className={styles.facts}>
            {category.length > 0 && <span>{category.join(" · ")}</span>}
            <span>{app.namespaces.join(" · ")}</span>
            {links.map((href) => (
              <External key={href} href={href} />
            ))}
          </div>
        </div>
      </div>
      {children}
    </header>
  );
}
