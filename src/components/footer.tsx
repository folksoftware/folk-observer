import Image from "next/image";
import { folkHref } from "@/lib/mode";
import styles from "./footer.module.css";
import { TextLink } from "./ui/text-link";

export function Footer() {
  return (
    <>
      {/* Decorative: the folk.lol crow, peering up over the bottom edge. */}
      <Image
        className={styles.crow}
        src="/crow.png"
        alt=""
        aria-hidden="true"
        width={1080}
        height={1920}
        sizes="(max-width: 1583px) 24vw, 380px"
        // On short pages this sits above the fold and, being the largest
        // painted element, becomes the LCP - lazy-loading it would delay that
        // metric. `priority` is deprecated in Next 16, which asks for these two
        // directly. Low quality is free here: it renders at 45% opacity.
        loading="eager"
        fetchPriority="high"
        quality={45}
      />
      <footer className={styles.footer}>
        <TextLink
          className={styles.link}
          href="https://folk.lol"
          target="_blank"
          rel="noopener"
        >
          GAME
        </TextLink>
        <TextLink className={styles.link} href={folkHref("nerd")}>
          REPOS
        </TextLink>
        <TextLink
          className={styles.link}
          href="https://bsky.app/profile/folk.lol"
          target="_blank"
          rel="noreferrer"
        >
          BSKY
        </TextLink>
        {/* biome-ignore lint/performance/noImgElement: pixel art, and Next's
            optimizer would resample it on the way down to 1.25rem */}
        <img
          className={styles.point}
          src="/cursor/hand@2x.png"
          alt=""
          aria-hidden="true"
          width={64}
          height={64}
        />
        <TextLink
          className={styles.link}
          href="https://folk.software"
          target="_blank"
          rel="noopener"
        >
          FOLK.SOFTWARE
        </TextLink>
      </footer>
    </>
  );
}
