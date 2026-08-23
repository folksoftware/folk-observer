import Link from "next/link";
import { playerHref } from "@/lib/links";
import type { PlayerSummary } from "@/lib/player";
import { AvatarPortrait } from "./avatar-portrait";
import styles from "./player-grid.module.css";

const SIZE = 84;

export function PlayerGrid({ players }: { players: PlayerSummary[] }) {
  return (
    <ul className={styles.grid}>
      {players.map((player) => (
        <li key={player.actor}>
          <Link className={styles.player} href={playerHref(player.actor)}>
            {player.portrait ? (
              <AvatarPortrait
                layers={player.portrait.layers}
                size={SIZE}
                pixelated={player.portrait.pixelated}
                shape="squircle"
              />
            ) : (
              <div className={styles.faceless} aria-hidden="true" />
            )}
            <span className={styles.name}>{player.name}</span>
            {player.handle && (
              <span className={styles.handle}>@{player.handle}</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
