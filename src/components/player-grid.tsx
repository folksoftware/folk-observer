import Link from "next/link";
import { playerHref } from "@/lib/links";
import type { PlayerSummary } from "@/lib/player";
import { AvatarPortrait } from "./avatar-portrait";
import styles from "./player-grid.module.css";

const SIZE = 84;

const CLAMPS_AT = 18;

function fullLabel({ name, handle }: PlayerSummary) {
  const at = handle ? `@${handle}` : "";
  if (at.length > CLAMPS_AT) return at;
  if (name.length > CLAMPS_AT) return name;
  return undefined;
}

export function PlayerGrid({ players }: { players: PlayerSummary[] }) {
  return (
    <ul className={styles.grid}>
      {players.map((player) => (
        <li key={player.actor}>
          <Link
            className={styles.player}
            href={playerHref(player.actor)}
            data-full={fullLabel(player)}
          >
            <AvatarPortrait
              layers={player.portrait.layers}
              size={SIZE}
              shape="squircle"
            />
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
