import Image from "next/image";
import Link from "next/link";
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
        <Link
          key={option.mode}
          className={
            mode === option.mode
              ? `${styles.option} ${styles.on}`
              : styles.option
          }
          href={hrefs[option.mode]}
          aria-current={mode === option.mode ? "page" : undefined}
          aria-label={option.label}
          title={option.label}
        >
          <Image
            className={styles.icon}
            src={option.src}
            alt=""
            width={ICON}
            height={ICON}
          />
        </Link>
      ))}
    </nav>
  );
}
