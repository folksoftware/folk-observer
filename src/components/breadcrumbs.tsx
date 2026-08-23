import Link from "next/link";
import { collectionHref, repoHref } from "@/lib/links";
import styles from "./breadcrumbs.module.css";

export function Breadcrumbs({
  actor,
  collection,
  rkey,
  actions,
}: {
  actor: string;
  collection?: string;
  rkey?: string;
  /** Right-aligned slot on the same row, e.g. the nerd/artist switch. */
  actions?: React.ReactNode;
}) {
  return (
    <nav className={styles.crumbs}>
      <Link href="/">folk.observer</Link>
      <span className={styles.sep}>/</span>
      <Link href={repoHref(actor)}>{actor}</Link>
      {collection && (
        <>
          <span className={styles.sep}>/</span>
          <Link href={collectionHref(actor, collection)}>{collection}</Link>
        </>
      )}
      {rkey && (
        <>
          <span className={styles.sep}>/</span>
          <span>{rkey}</span>
        </>
      )}
      {actions && <span className={styles.actions}>{actions}</span>}
    </nav>
  );
}
