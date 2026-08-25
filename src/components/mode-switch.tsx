"use client";

import Image from "next/image";
import Link from "next/link";
import { useSpringPress } from "@/components/ui/use-spring-press";
import { homeHref, type Mode } from "@/lib/mode";
import styles from "./mode-switch.module.css";

const ICON = 22;

const OPTIONS = [
  {
    mode: "nerd",
    src: "/mode/nerd.webp",
    label: "nerd view: repos, collections, raw records",
  },
  {
    mode: "artist",
    src: "/mode/artist.webp",
    label: "artist view: just the player, their face and badges",
  },
] as const;

function ModeOption({
  href,
  src,
  label,
  isCurrent,
}: {
  href: string;
  src: string;
  label: string;
  isCurrent: boolean;
}) {
  const spring = useSpringPress<HTMLAnchorElement>();

  return (
    <Link
      {...spring}
      className={isCurrent ? `${styles.option} ${styles.on}` : styles.option}
      href={href}
      aria-current={isCurrent ? "page" : undefined}
      aria-label={label}
      title={label}
    >
      <Image
        className={styles.icon}
        src={src}
        alt=""
        width={ICON}
        height={ICON}
      />
    </Link>
  );
}

export function ModeSwitch({
  mode,
  nerdHref = "/",
  artistHref = homeHref("artist"),
}: {
  mode: Mode;
  nerdHref?: string;
  artistHref?: string;
}) {
  const hrefs = { nerd: nerdHref, artist: artistHref };

  return (
    <nav className={styles.switch} aria-label="page mode">
      {OPTIONS.map((option) => (
        <ModeOption
          key={option.mode}
          href={hrefs[option.mode]}
          src={option.src}
          label={option.label}
          isCurrent={mode === option.mode}
        />
      ))}
    </nav>
  );
}
