import { iconThumbnail } from "@/lib/apps/icon";
import styles from "./app-icon.module.css";

/**
 * A background, not an img: some at-store icons 404, and a failed background
 * leaves the same blank square as a missing icon, not a broken-image glyph.
 * `rank` sits on its bottom-right corner.
 */
export function AppIcon({
  url,
  size,
  rank,
}: {
  url: string | null;
  size: number;
  rank?: number;
}) {
  return (
    <span
      className={styles.icon}
      style={
        {
          "--size": `${size}px`,
          backgroundImage: url
            ? `url(${JSON.stringify(iconThumbnail(url))})`
            : undefined,
        } as React.CSSProperties
      }
    >
      {rank !== undefined && <span className={styles.rank}>{rank}</span>}
    </span>
  );
}
