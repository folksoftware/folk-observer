import type { Player, PlayerBadge } from "@/lib/player";
import { AvatarPortrait } from "./avatar-portrait";
import styles from "./player-card.module.css";

const PORTRAIT_SIZE = 200;
const BADGE_SIZE = 56;

/** A face and a name. Anything technical lives on the repo page instead. */
export function PlayerCard({ player }: { player: Player }) {
  return (
    <section className={styles.player}>
      {player.portrait ? (
        <AvatarPortrait
          layers={player.portrait.layers}
          size={PORTRAIT_SIZE}
          pixelated={player.portrait.pixelated}
          shape="squircle"
        />
      ) : (
        <div className={styles.faceless} aria-hidden="true" />
      )}

      <h1 className={styles.name}>{player.name}</h1>
      {player.handle && <p className={styles.handle}>@{player.handle}</p>}

      {!player.registered && (
        <p className={styles.note}>Not a FOLK player yet.</p>
      )}
    </section>
  );
}

export function PlayerBadges({ badges }: { badges: PlayerBadge[] }) {
  if (badges.length === 0) return null;

  return (
    <ul className={styles.badges} aria-label="badges">
      {badges.map((badge) => (
        // Keyed by the award: the same badge can be awarded twice.
        <li key={badge.awardUri} className={styles.badge}>
          <div className={styles.tile}>
            {badge.imageUrl && (
              // biome-ignore lint/performance/noImgElement: blobs come from arbitrary PDS hosts
              <img
                className={styles.art}
                src={badge.imageUrl}
                alt=""
                width={BADGE_SIZE}
                height={BADGE_SIZE}
              />
            )}
          </div>
          <div className={styles.text}>
            <span className={styles.badgeName}>{badge.name ?? "badge"}</span>
            {badge.description && (
              <span className={styles.description}>{badge.description}</span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
