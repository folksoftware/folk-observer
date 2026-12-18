import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { ModeSwitch } from "@/components/mode-switch";
import { RepoView } from "@/components/repo-view";
import { ErrorMessage } from "@/components/ui/message";
import { PageShell } from "@/components/ui/page-shell";
import {
  canonicalActor,
  displayActor,
  loadIdentity,
  loadRepo,
} from "@/lib/atproto/cached";
import { partitionCollections } from "@/lib/atproto/repo";
import { AtprotoError } from "@/lib/atproto/resolve";
import { normalizeActor } from "@/lib/atproto/uri";
import { breadcrumbList } from "@/lib/jsonld";
import { decodeParam, playerHref, repoHref } from "@/lib/links";
import { absoluteUrl, hostOf, plural, truncate } from "@/lib/seo";

export async function generateMetadata({
  params,
}: PageProps<"/at/[actor]">): Promise<Metadata> {
  const raw = decodeParam((await params).actor);

  let identity: Awaited<ReturnType<typeof loadIdentity>>;
  try {
    identity = await loadIdentity(raw);
  } catch {
    // An unresolvable handle is a dead URL, not a page worth indexing.
    return { title: raw, robots: { index: false, follow: false } };
  }

  const display = displayActor(identity);
  const canonical = repoHref(canonicalActor(identity));

  let description = `Every collection in the atproto repo of ${display} (${identity.did}), served from ${hostOf(identity.pds)}.`;
  try {
    const repo = await loadRepo(identity.pds, identity.did);
    const { folk, other } = partitionCollections(repo.collections);
    description = `${display} holds ${plural(folk.length, "FOLK collection")} and ${plural(other.length, "other collection")} in its atproto repo on ${hostOf(identity.pds)}.`;
  } catch {
    // describeRepo failing does not invalidate the identity-based description.
  }

  return {
    title: display,
    description: truncate(description),
    alternates: { canonical },
    openGraph: {
      type: "profile",
      url: canonical,
      title: display,
      description: truncate(description),
    },
  };
}

export default async function RepoPage({ params }: PageProps<"/at/[actor]">) {
  const raw = decodeParam((await params).actor);
  const actor = normalizeActor(raw);
  if (!actor) notFound();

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
                  ...(identity.handle
                    ? { alternateName: `@${identity.handle}` }
                    : {}),
                },
              },
              breadcrumbList([{ name: display, path: canonical }]),
            ],
          }}
        />
        <Breadcrumbs
          actor={raw}
          actions={
            <ModeSwitch
              mode="nerd"
              nerdHref={repoHref(raw)}
              artistHref={playerHref(raw)}
            />
          }
        />
        <RepoView
          actor={raw}
          identity={identity}
          collections={repo.collections}
        />
      </PageShell>
    );
  } catch (error) {
    const message =
      error instanceof AtprotoError ? error.message : "Unexpected failure";
    return (
      <PageShell>
        <Breadcrumbs
          actor={raw}
          actions={
            <ModeSwitch
              mode="nerd"
              nerdHref={repoHref(raw)}
              artistHref={playerHref(raw)}
            />
          }
        />
        <ErrorMessage>{message}</ErrorMessage>
      </PageShell>
    );
  }
}
