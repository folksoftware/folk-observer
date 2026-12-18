import Image from "next/image";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { folkHref, type Mode } from "@/lib/mode";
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
  nerdHref = folkHref("nerd"),
  artistHref = folkHref("artist"),
}: {
  mode: Mode;
  nerdHref?: string;
  artistHref?: string;
}) {
  const hrefs = { nerd: nerdHref, artist: artistHref };

  return (
    <SegmentedNav
      label="page mode"
      links={OPTIONS.map((option) => ({
        href: hrefs[option.mode],
        label: option.label,
        current: mode === option.mode,
        icon: (
          <Image
            className={styles.icon}
            src={option.src}
            alt=""
            width={ICON}
            height={ICON}
          />
        ),
      }))}
    />
  );
}
