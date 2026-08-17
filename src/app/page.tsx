import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SearchForm } from "@/components/search-form";
import { List, Row, RowLabel, RowMeta, RowNote } from "@/components/ui/list";
import { EmptyState, ErrorMessage } from "@/components/ui/message";
import { PageShell } from "@/components/ui/page-shell";
import { Pill } from "@/components/ui/pill";
import { SectionTitle } from "@/components/ui/section-title";
import { actorId, normalizeActor, parseAtUri } from "@/lib/atproto/uri";
import { getFolkLexicons, getFolkRepos, summarize } from "@/lib/folk";
import { hrefForAtUri, repoHref } from "@/lib/links";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/seo";
import styles from "./page.module.css";

export const metadata: Metadata = {
  // `?invalid=` is a rendering detail of the search form, never a distinct page.
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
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

  redirect(`/?invalid=${encodeURIComponent(input)}`);
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const { invalid } = await searchParams;

  const { lexicons } = await getFolkLexicons().catch(() => ({ lexicons: [] }));
  const repos = await getFolkRepos(lexicons).catch(() => []);
  const collections = summarize(lexicons, repos);

  return (
    <PageShell>
      <h1 className={styles.title}>folk observer</h1>
      <p className={styles.lede}>
        A projection of the atmosphere. Repos host the records; this only reads
        them.
      </p>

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
