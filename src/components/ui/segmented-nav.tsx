"use client";

import Link from "next/link";
import styles from "./segmented-nav.module.css";
import { useSpringPress } from "./use-spring-press";

export type SegmentedLink = {
  href: string;
  label: string;
  current: boolean;
  /** Shown instead of the label, which then names the link and titles it. */
  icon?: React.ReactNode;
};

function Option({ href, label, current, icon }: SegmentedLink) {
  const spring = useSpringPress<HTMLAnchorElement>();

  return (
    <Link
      {...spring}
      className={current ? `${styles.option} ${styles.on}` : styles.option}
      href={href}
      aria-current={current ? "page" : undefined}
      aria-label={icon ? label : undefined}
      title={icon ? label : undefined}
    >
      {icon ?? label}
    </Link>
  );
}

/** A pill of links, the current one tinted green. Each option is its own URL. */
export function SegmentedNav({
  label,
  links,
}: {
  label: string;
  links: SegmentedLink[];
}) {
  return (
    <nav className={styles.switch} aria-label={label}>
      {links.map((link) => (
        <Option key={link.href} {...link} />
      ))}
    </nav>
  );
}
