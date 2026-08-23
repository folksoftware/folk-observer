import { Geist_Pixel } from "next/font/google";
import styles from "./wordmark.module.css";

const geistPixel = Geist_Pixel({
  subsets: ["latin"],
  weight: "400",
  adjustFontFallback: false,
  fallback: ["ui-monospace", "monospace"],
});

/**
 * The site wordmark. Screen readers get the plain string, not the two spans.
 *
 * `as` exists because the mark is only the page's heading on the home page; on
 * a player page the person's name is, and two `h1`s would fight over it.
 */
export function Wordmark({
  className,
  as: Tag = "h1",
}: {
  className?: string;
  as?: "h1" | "div";
}) {
  return (
    <Tag
      className={`${styles.wordmark} ${geistPixel.className}${
        className ? ` ${className}` : ""
      }`}
      aria-label="folk observer"
    >
      <span className={styles.word} aria-hidden="true">
        FOLK
      </span>
      <span className={styles.word} aria-hidden="true">
        OBSERVER
      </span>
    </Tag>
  );
}
