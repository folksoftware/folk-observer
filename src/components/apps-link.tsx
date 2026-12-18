"use client";

import Link from "next/link";
import { useSpringPress } from "@/components/ui/use-spring-press";
import styles from "./apps-link.module.css";

/** Header link to the /apps ranking, shaped like the mode switch beside it. */
export function AppsLink() {
  const spring = useSpringPress<HTMLAnchorElement>();

  return (
    <Link {...spring} className={styles.link} href="/apps">
      apps
    </Link>
  );
}
