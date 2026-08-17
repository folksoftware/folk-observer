import Link from "next/link";
import type { Badge } from "@/lib/badge";
import styles from "./badge-card.module.css";
import { Card } from "./ui/card";
import { Field, Fields } from "./ui/field";

const SIZE = 96;

/**
 * Badge art is a blob on an arbitrary PDS, so it goes through a plain `img`:
 * the Next image optimizer would need every possible host allowlisted, and the
 * marks are small, already-compressed webp/png that gain nothing from a resize.
 */
export function BadgeCard({ badge }: { badge: Badge }) {
  return (
    <Card className={styles.card}>
      {badge.imageUrl ? (
        // biome-ignore lint/performance/noImgElement: blobs come from arbitrary PDS hosts
        <img
          className={styles.art}
          src={badge.imageUrl}
          alt={badge.name ? `${badge.name} badge` : "Badge"}
          width={SIZE}
          height={SIZE}
        />
      ) : (
        <div aria-hidden className={styles.placeholder} />
      )}

      <div className={styles.body}>
        {badge.name && <div className={styles.name}>{badge.name}</div>}
        {badge.description && (
          <p className={styles.description}>{badge.description}</p>
        )}
        <Fields>
          <Field label="issuer">{badge.issuer}</Field>
          {badge.issuedAt && <Field label="issued">{badge.issuedAt}</Field>}
          <Field label="definition">
            {badge.definitionHref ? (
              <Link href={badge.definitionHref}>{badge.definitionUri}</Link>
            ) : (
              badge.definitionUri
            )}
          </Field>
        </Fields>
      </div>
    </Card>
  );
}
