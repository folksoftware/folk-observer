"use client";

import Link from "next/link";
import { useSpringPress } from "@/components/ui/use-spring-press";
import styles from "./header-link.module.css";

/** Header link to another section (apps, folk), shaped like the mode switch. */
export function HeaderLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const spring = useSpringPress<HTMLAnchorElement>();
  return (
    <Link {...spring} className={styles.link} href={href}>
      {children}
    </Link>
  );
}
