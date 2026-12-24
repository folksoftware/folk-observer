import Link from "next/link";
import { Wordmark } from "@/components/wordmark";
import styles from "./site-header.module.css";

/**
 * The page top shared by every non-repo page: wordmark, pill actions, lede.
 * With `homeHref` the wordmark is a link and not the page's `h1`, which the
 * page then renders itself.
 */
export function SiteHeader({
  homeHref,
  lede,
  children,
}: {
  homeHref?: string;
  lede?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <>
      <div className={styles.header}>
        {homeHref ? (
          <Link href={homeHref} aria-label="folk observer home">
            <Wordmark as="div" />
          </Link>
        ) : (
          <Wordmark />
        )}
        {children && <div className={styles.actions}>{children}</div>}
      </div>
      {lede && <p className={styles.lede}>{lede}</p>}
    </>
  );
}
