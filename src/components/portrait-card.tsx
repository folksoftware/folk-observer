import type { Layer } from "@/lib/avatar";
import { AvatarPortrait } from "./avatar-portrait";
import styles from "./portrait-card.module.css";
import { Card } from "./ui/card";

/**
 * Either the composited blob the repo stores, or a stack of catalog traits
 * resolved slot by slot. `stored` records which of those traits actually came
 * from the record, so the rest can be labelled as defaults.
 */
export type Portrait =
  | { kind: "blob"; url: string; cid: string }
  | { kind: "traits"; layers: Layer[]; stored: Record<string, unknown> };

export function PortraitCard({
  portrait,
  tryOn,
}: {
  portrait: Portrait;
  /** Slots overridden through `?try=`, shown as such next to the layer. */
  tryOn: Record<string, string>;
}) {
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
            pixelated={false}
            shape="squircle"
          />
          <div className={`${styles.meta} ${styles.cid}`}>
            <div>blob</div>
            <div>{portrait.cid}</div>
          </div>
        </>
      ) : (
        <>
          <AvatarPortrait layers={portrait.layers} shape="squircle" />
          <div className={styles.meta}>
            {portrait.layers.map((l) => (
              <div key={`${l.slot}-${l.key}`}>
                {l.slot} · {l.kind === "color" ? l.color : l.key}
                {tryOn[l.slot] !== undefined
                  ? " (try-on)"
                  : portrait.stored[l.slot] === undefined && " (default)"}
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
