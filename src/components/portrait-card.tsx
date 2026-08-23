import type { Layer } from "@/lib/avatar";
import { AvatarPortrait } from "./avatar-portrait";
import styles from "./portrait-card.module.css";
import { Card } from "./ui/card";

const SIZE = 120;

/** Either the composited blob the repo stores, or a stack of traits. */
export type Portrait =
  | { kind: "blob"; url: string; cid: string }
  | { kind: "traits"; layers: Layer[] };

export function PortraitCard({ portrait }: { portrait: Portrait }) {
  return (
    <Card className={styles.card}>
      {portrait.kind === "blob" ? (
        <>
          <AvatarPortrait
            layers={[
              {
                kind: "image",
                url: portrait.url,
                slot: "avatar",
                key: "blob",
              },
            ]}
            size={SIZE}
            shape="squircle"
          />
          <div className={`${styles.meta} ${styles.cid}`}>
            <div>blob</div>
            <div>{portrait.cid}</div>
          </div>
        </>
      ) : (
        <AvatarPortrait layers={portrait.layers} size={SIZE} shape="squircle" />
      )}
    </Card>
  );
}
