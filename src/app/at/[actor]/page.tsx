import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { ModeSwitch } from "@/components/mode-switch";
import { RepoView } from "@/components/repo-view";
import { ErrorMessage } from "@/components/ui/message";
import { PageShell } from "@/components/ui/page-shell";
import { canonicalActor, displayActor, loadIdentity, loadRepo } from "@/lib/atproto/cached";
import { partitionCollections } from "@/lib/atproto/repo";
import { failureMessage } from "@/lib/atproto/resolve";
import { normalizeActor } from "@/lib/atproto/uri";
import { breadcrumbList } from "@/lib/jsonld";
import { decodeParam, playerHref, repoHref } from "@/lib/links";
import { SITE_NAME, absoluteUrl, hostOf, plural, truncate } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/at/[actor]">): Promise<Metadata> {
  const raw = decodeParam((await params).actor);

  let identity: Awaited<ReturnType<typeof loadIdentity>>;

  try {
    identity = await loadIdentity(raw);
  } catch {
    // An unresolvable handle is a dead URL, not a page worth indexing.
    return { title: raw, robots: { index: false, follow: false } };
  }

  const display = displayActor(identity);
  const title = `${display} atproto repo`;
  const canonical = repoHref(canonicalActor(identity));

  let description = `Every collection in the atproto repo of ${display} (${identity.did}), served from ${hostOf(identity.pds)}.`;

  try {
    const repo = await loadRepo(identity.pds, identity.did);
    const { folk } = partitionCollections(repo.collections);
    const ofFolk = folk.length > 0 ? `, ${folk.length} of them from FOLK,` : "";

    description = `${display} has ${plural(repo.collections.length, "collection")}${ofFolk} in its atproto repo on ${hostOf(identity.pds)}. Browse its records and identity.`;
  } catch {
    // describeRepo failing does not invalidate the identity-based description.
  }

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
}

export default async function RepoPage({ params }: PageProps<"/at/[actor]">) {
  const raw = decodeParam((await params).actor);
  const actor = normalizeActor(raw);

  if (!actor) {
    notFound();
  }

  const breadcrumbs = (
    <Breadcrumbs
      actor={raw}
      actions={<ModeSwitch mode="nerd" nerdHref={repoHref(raw)} artistHref={playerHref(raw)} />}
    />
  );

  try {
    const identity = await loadIdentity(raw);
    const repo = await loadRepo(identity.pds, identity.did);
    const canonical = repoHref(canonicalActor(identity));
    const display = displayActor(identity);

    return (
      <PageShell>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "ProfilePage",
                "@id": absoluteUrl(canonical),
                url: absoluteUrl(canonical),
                name: display,
                mainEntity: {
                  "@type": "Person",
                  name: display,
                  identifier: identity.did,
                  ...(identity.handle ? { alternateName: `@${identity.handle}` } : {}),
                },
              },
              breadcrumbList([{ name: display, path: canonical }]),
            ],
          }}
        />
        {breadcrumbs}
        <RepoView actor={raw} identity={identity} collections={repo.collections} />
      </PageShell>
    );
  } catch (error) {
    return (
      <PageShell>
        {breadcrumbs}
        <ErrorMessage>{failureMessage(error)}</ErrorMessage>
      </PageShell>
    );
  }
}
