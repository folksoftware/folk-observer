import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModeSwitch } from "@/components/mode-switch";
import { PlayerBadges, PlayerCard } from "@/components/player-card";
import { SiteHeader } from "@/components/site-header";
import { ErrorMessage } from "@/components/ui/message";
import { PageShell } from "@/components/ui/page-shell";
import { canonicalActor, loadIdentity } from "@/lib/atproto/cached";
import { AtprotoError } from "@/lib/atproto/resolve";
import { normalizeActor } from "@/lib/atproto/uri";
import { decodeParam, playerHref, repoHref } from "@/lib/links";
import { folkHref } from "@/lib/mode";
import { loadPlayer } from "@/lib/player";
import { SITE_NAME, plural, truncate } from "@/lib/seo";

/** One line about a player that never mentions a repo, a DID, or a host. */
function describe(name: string, badges: number, registered: boolean): string {
  if (!registered) {
    return `${name} has not made a FOLK profile yet.`;
  }

  return badges > 0 ? `${name} on FOLK, with ${plural(badges, "badge")}.` : `${name} on FOLK.`;
}

export async function generateMetadata({
  params,
}: PageProps<"/player/[actor]">): Promise<Metadata> {
  const raw = decodeParam((await params).actor);

  try {
    const identity = await loadIdentity(raw);
    const player = await loadPlayer(raw);
    const canonical = playerHref(canonicalActor(identity));
    const title = `${player.name} - FOLK player`;
    const description = describe(player.name, player.badges.length, player.registered);

    return {
      title,
      description: truncate(description),
      alternates: { canonical },
      openGraph: {
        type: "profile",
        siteName: SITE_NAME,
        url: canonical,
        title,
        description: truncate(description),
      },
    };
  } catch {
    // An unresolvable handle is a dead URL, not a page worth indexing.
    return { title: raw, robots: { index: false, follow: false } };
  }
}

export default async function PlayerPage({ params }: PageProps<"/player/[actor]">) {
  const raw = decodeParam((await params).actor);

  if (!normalizeActor(raw)) {
    notFound();
  }

  const header = (
    <SiteHeader homeHref={folkHref("artist")}>
      <ModeSwitch mode="artist" nerdHref={repoHref(raw)} artistHref={playerHref(raw)} />
    </SiteHeader>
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
