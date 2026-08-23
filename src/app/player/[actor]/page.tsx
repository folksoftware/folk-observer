import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ModeSwitch } from "@/components/mode-switch";
import { PlayerBadges, PlayerCard } from "@/components/player-card";
import { ErrorMessage } from "@/components/ui/message";
import { PageShell } from "@/components/ui/page-shell";
import { Wordmark } from "@/components/wordmark";
import { canonicalActor, loadIdentity } from "@/lib/atproto/cached";
import { AtprotoError } from "@/lib/atproto/resolve";
import { normalizeActor } from "@/lib/atproto/uri";
import { decodeParam, playerHref, repoHref } from "@/lib/links";
import { homeHref } from "@/lib/mode";
import { loadPlayer } from "@/lib/player";
import { plural, truncate } from "@/lib/seo";
import styles from "./page.module.css";

/** One line about a player that never mentions a repo, a DID, or a host. */
function describe(name: string, badges: number, registered: boolean): string {
  if (!registered) return `${name} has not made a FOLK profile yet.`;
  return badges > 0
    ? `${name} on FOLK, with ${plural(badges, "badge")}.`
    : `${name} on FOLK.`;
}

export async function generateMetadata({
  params,
}: PageProps<"/player/[actor]">): Promise<Metadata> {
  const raw = decodeParam((await params).actor);

  try {
    const identity = await loadIdentity(raw);
    const player = await loadPlayer(raw);
    const canonical = playerHref(canonicalActor(identity));
    const description = describe(
      player.name,
      player.badges.length,
      player.registered,
    );

    return {
      title: player.name,
      description: truncate(description),
      alternates: { canonical },
      openGraph: {
        type: "profile",
        url: canonical,
        title: player.name,
        description: truncate(description),
      },
    };
  } catch {
    // An unresolvable handle is a dead URL, not a page worth indexing.
    return { title: raw, robots: { index: false, follow: false } };
  }
}

export default async function PlayerPage({
  params,
}: PageProps<"/player/[actor]">) {
  const raw = decodeParam((await params).actor);
  if (!normalizeActor(raw)) notFound();

  const header = (
    <div className={styles.header}>
      <Link href={homeHref("artist")} aria-label="folk observer home">
        <Wordmark as="div" />
      </Link>
      <ModeSwitch
        mode="artist"
        nerdHref={repoHref(raw)}
        artistHref={playerHref(raw)}
      />
    </div>
  );

  try {
    const player = await loadPlayer(raw);
    return (
      <PageShell>
        {header}
        <PlayerCard player={player} />
        <PlayerBadges badges={player.badges} />
      </PageShell>
    );
  } catch (error) {
    // Artists get the outcome, not the protocol step that produced it.
    const message =
      error instanceof AtprotoError
        ? `Could not find anyone called ${raw}.`
        : "Something went wrong looking that up.";
    return (
      <PageShell>
        {header}
        <ErrorMessage>{message}</ErrorMessage>
      </PageShell>
    );
  }
}
