import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { HeaderLink } from "@/components/header-link";
import { ModeSwitch } from "@/components/mode-switch";
import { PlayerGrid } from "@/components/player-grid";
import { SearchForm } from "@/components/search-form";
import { SiteHeader } from "@/components/site-header";
import { List, Row, RowLabel, RowMeta, RowNote } from "@/components/ui/list";
import { EmptyState, ErrorMessage } from "@/components/ui/message";
import { PageShell } from "@/components/ui/page-shell";
import { Pill } from "@/components/ui/pill";
import { SectionTitle } from "@/components/ui/section-title";
import { appsHref, DEFAULT_RANGE } from "@/lib/apps/range";
import { actorId, normalizeActor, parseAtUri } from "@/lib/atproto/uri";
import { getFolkLexicons, getFolkRepos, summarize } from "@/lib/folk";
import { hrefForAtUri, playerHref, repoHref } from "@/lib/links";
import { folkHref, parseMode } from "@/lib/mode";
import { listPlayers } from "@/lib/player";
import {
  SITE_DESCRIPTION,
  SITE_LEDE,
  SITE_LEDE_ARTIST,
  SITE_NAME,
  SITE_TAGLINE,
} from "@/lib/seo";

const PATH = folkHref("nerd");

export const metadata: Metadata = {
  title: SITE_TAGLINE,
  // `?invalid=` is a rendering detail of the search form and `?faaah` is a
  // choice of view, never a distinct page.
  alternates: { canonical: PATH },
  openGraph: {
    type: "website",
    url: PATH,
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
};

async function observe(formData: FormData) {
  "use server";
  const input = String(formData.get("q") ?? "").trim();

  const uri = parseAtUri(input);
  if (uri) redirect(hrefForAtUri(uri));

  const actor = normalizeActor(input);
  if (actor) redirect(repoHref(actorId(actor)));

  redirect(`${PATH}?invalid=${encodeURIComponent(input)}`);
}

/**
 * Same input, one destination. An artist who pastes a full record uri still
 * lands on the player it belongs to - the record itself is nerd territory.
 */
async function findPlayer(formData: FormData) {
  "use server";
  const input = String(formData.get("q") ?? "").trim();

  const uri = parseAtUri(input);
  if (uri) redirect(playerHref(actorId(uri.actor)));

  const actor = normalizeActor(input);
  if (actor) redirect(playerHref(actorId(actor)));

  redirect(`${folkHref("artist")}&invalid=${encodeURIComponent(input)}`);
}

/**
 * Streamed: the list waits on every player's PDS, and the slowest one - often
 * a dead host running out its timeout - should not hold back the search box.
 */
async function Players() {
  const players = await listPlayers();
  return players.length > 0 ? (
    <PlayerGrid players={players} />
  ) : (
    <EmptyState>No players found yet.</EmptyState>
  );
}

export default async function Folk({ searchParams }: PageProps<"/folk">) {
  const params = await searchParams;
  const { invalid } = params;
  const mode = parseMode(params);

  const actions = (
    <>
      <HeaderLink href={appsHref(DEFAULT_RANGE)}>apps</HeaderLink>
      <ModeSwitch mode={mode} />
    </>
  );

  if (mode === "artist") {
    return (
      <PageShell>
        <SiteHeader lede={SITE_LEDE_ARTIST}>{actions}</SiteHeader>

        <SearchForm
          action={findPlayer}
          placeholder="handle, e.g. gudulin.com"
          submitLabel="look up"
          destination="player"
        />
        {invalid && (
          <ErrorMessage>Could not read that as a name: {invalid}</ErrorMessage>
        )}

        <SectionTitle>folk players</SectionTitle>
        <Suspense fallback={<EmptyState>Looking for players...</EmptyState>}>
          <Players />
        </Suspense>
      </PageShell>
    );
  }

  const { lexicons } = await getFolkLexicons().catch(() => ({ lexicons: [] }));
  const repos = await getFolkRepos(lexicons).catch(() => []);
  const collections = summarize(lexicons, repos);

  return (
    <PageShell>
      <SiteHeader lede={SITE_LEDE}>{actions}</SiteHeader>

      <SearchForm action={observe} />
      {invalid && (
        <ErrorMessage>Not a handle, DID, or at:// URI: {invalid}</ErrorMessage>
      )}

      <SectionTitle count={collections.length}>folk lexicons</SectionTitle>
      <List>
        {collections.map(({ nsid, published, holders, breakable }) => (
          <Row key={nsid}>
            <RowLabel>{nsid}</RowLabel>
            <RowMeta>
              <RowNote>
                {holders} {holders === 1 ? "repo" : "repos"}
              </RowNote>
              <Pill>{breakable ? "safe to break" : "frozen"}</Pill>
              <Pill tone={published ? "ok" : "neutral"}>
                {published
                  ? "published"
                  : breakable
                    ? "no schema"
                    : "unspecified"}
              </Pill>
            </RowMeta>
          </Row>
        ))}
      </List>

      <SectionTitle count={repos.length}>repos in the atmosphere</SectionTitle>
      {repos.length === 0 ? (
        <EmptyState>Nothing found on the relay yet.</EmptyState>
      ) : (
        <List>
          {repos.map((repo) => (
            <Row key={repo.did} href={repoHref(repo.handle ?? repo.did)}>
              <RowLabel>{repo.handle ?? repo.did}</RowLabel>
              <RowNote>{repo.collections.join(" · ")}</RowNote>
            </Row>
          ))}
        </List>
      )}
    </PageShell>
  );
}
