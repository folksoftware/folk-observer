import type { Layer } from "@/lib/avatar";
import styles from "./avatar-portrait.module.css";

export function AvatarPortrait({
  layers,
  size = 160,
  shape = "rounded",
}: {
  layers: Layer[];
  size?: number;
  shape?: "rounded" | "squircle";
}) {
  const background = layers.find((l) => l.kind === "color");
  const images = layers.filter((l) => l.kind === "image");

  return (
    <div
      className={
        shape === "squircle"
          ? `${styles.frame} ${styles.squircle}`
          : styles.frame
      }
      style={
        {
          "--size": `${size}px`,
          backgroundColor:
            background?.kind === "color" ? background.color : undefined,
        } as React.CSSProperties
      }
    >
      {images.map((layer) => (
        // oxlint-disable-next-line nextjs/no-img-element -- layers come from arbitrary PDS hosts
        <img
          key={`${layer.slot}-${layer.key}`}
          className={styles.layer}
          src={layer.url}
          alt=""
        />
      ))}
    </div>
  );
}
