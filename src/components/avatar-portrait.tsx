import type { Layer } from "@/lib/avatar";
import styles from "./avatar-portrait.module.css";

export function AvatarPortrait({
  layers,
  size = 160,
  pixelated = true,
  shape = "rounded",
}: {
  layers: Layer[];
  size?: number;
  shape?: "rounded" | "squircle";
  /**
   * Catalog trait art is stacked at its native size and upscaled, so it keeps
   * nearest-neighbour sampling. A composited avatar blob is downscaled into the
   * frame instead, where nearest-neighbour only adds aliasing.
   */
  pixelated?: boolean;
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
        // biome-ignore lint/performance/noImgElement: layers come from arbitrary PDS hosts
        <img
          key={`${layer.slot}-${layer.key}`}
          className={
            pixelated ? `${styles.layer} ${styles.pixelated}` : styles.layer
          }
          src={layer.url}
          alt=""
        />
      ))}
    </div>
  );
}
