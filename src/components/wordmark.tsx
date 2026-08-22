import { Geist_Pixel } from "next/font/google";
import styles from "./wordmark.module.css";

const geistPixel = Geist_Pixel({
  subsets: ["latin"],
  weight: "400",
  adjustFontFallback: false,
  fallback: ["ui-monospace", "monospace"],
});

/** The site wordmark. Screen readers get the plain string, not the two spans. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <h1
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
    </h1>
  );
}
