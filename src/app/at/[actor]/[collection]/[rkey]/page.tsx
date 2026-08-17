import { preloadFile } from "@pierre/diffs/ssr";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCard } from "@/components/badge-card";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { type Portrait, PortraitCard } from "@/components/portrait-card";
import { RecordJson } from "@/components/record-json";
import { Card } from "@/components/ui/card";
import { Field, Fields } from "@/components/ui/field";
import { ErrorMessage } from "@/components/ui/message";
import { PageShell } from "@/components/ui/page-shell";
import { SectionTitle } from "@/components/ui/section-title";
import {
  canonicalActor,
  displayActor,
  loadIdentity,
  loadRecord,
} from "@/lib/atproto/cached";
import { blobCid, isFolkCollection } from "@/lib/atproto/repo";
import { AtprotoError } from "@/lib/atproto/resolve";
import {
  formatAtUri,
  isNsid,
  isRkey,
  normalizeActor,
  tidToDate,
} from "@/lib/atproto/uri";
import { avatarBlobUrl, buildDrawPlan, getAvatarCatalog } from "@/lib/avatar";
import { BADGE_AWARD, isBadgeCollection, loadBadge } from "@/lib/badge";
import { registerFolkYurei } from "@/lib/diffs-theme";
import { breadcrumbList } from "@/lib/jsonld";
import { collectionHref, decodeParam, recordHref, repoHref } from "@/lib/links";
import { summarizeRecord } from "@/lib/record-summary";
import { absoluteUrl, truncate } from "@/lib/seo";

export async function generateMetadata({
  params,
}: PageProps<"/at/[actor]/[collection]/[rkey]">): Promise<Metadata> {
  const resolved = await params;
  const raw = decodeParam(resolved.actor);
  const collection = decodeParam(resolved.collection);
  const rkey = decodeParam(resolved.rkey);

  const hidden: Metadata = {
    title: rkey,
    robots: { index: false, follow: false },
  };
  if (!isNsid(collection) || !isRkey(rkey)) return hidden;

  let identity: Awaited<ReturnType<typeof loadIdentity>>;
  try {
    identity = await loadIdentity(raw);
  } catch {
    return hidden;
  }

  const display = displayActor(identity);
  const canonical = recordHref(canonicalActor(identity), collection, rkey);
  const created = tidToDate(rkey);

  let summary: string | null = null;
  let badgeName: string | null = null;
  let badgeDescription: string | null = null;
  try {
    const record = await loadRecord(
      identity.pds,
      identity.did,
      collection,
      rkey,
    );
    summary = summarizeRecord(record.value);

    // The same second hop the page body makes. `loadIdentity` and `loadRecord`
    // are memoized per request, so metadata and body share one set of network
    // calls; the OG route is a separate request and pays its own.
    if (isBadgeCollection(collection)) {
      const badge = await loadBadge(collection, record.value, {
        pds: identity.pds,
        did: identity.did,
        uri: formatAtUri({
          actor: { type: "did", did: identity.did },
          collection,
          rkey,
        }),
        display,
      });
      badgeName = badge?.name ?? null;
      badgeDescription = badge?.description ?? null;
    }
  } catch {
    return { ...hidden, alternates: { canonical } };
  }

  if (badgeName) {
    const awarded =
      collection === BADGE_AWARD
        ? `A ${badgeName} badge awarded to ${display}.`
        : `The ${badgeName} badge, defined by ${display}.`;
    return {
      title: `${badgeName} — ${collection}`,
      description: truncate(
        badgeDescription ? `${awarded} ${badgeDescription}` : awarded,
      ),
      alternates: { canonical },
      robots: { index: false, follow: true },
      openGraph: {
        type: "article",
        url: canonical,
        title: badgeName,
        description: truncate(badgeDescription ?? awarded),
        ...(created ? { publishedTime: created.toISOString() } : {}),
      },
    };
  }

  const context = `A ${collection} record held by ${display} in its atproto repo.`;
  // A one-word `displayName` is a legal summary but a useless snippet, so short
  // summaries get the surrounding context appended rather than standing alone.
  const description =
    summary && summary.length >= 60
      ? summary
      : summary
        ? `${summary} — ${context.charAt(0).toLowerCase()}${context.slice(1)}`
        : context;

  return {
    title: `${rkey} — ${collection}`,
    description: truncate(description),
    alternates: { canonical },
    // `?try=` renders a speculative portrait, not a distinct record.
    robots: isFolkCollection(collection)
      ? undefined
      : { index: false, follow: true },
    openGraph: {
      type: "article",
      url: canonical,
      title: `${rkey} — ${collection}`,
      description: truncate(description),
      ...(created ? { publishedTime: created.toISOString() } : {}),
    },
  };
}

/** `?try=hair:hair_09,background:red` overlays traits without touching the record. */
function parseTryOn(
  value: string | string[] | undefined,
): Record<string, string> {
  if (typeof value !== "string") return {};
  return Object.fromEntries(
    value
      .split(",")
      .map((pair) => pair.split(":"))
      .filter((parts): parts is [string, string] => parts.length === 2),
  );
}

async function renderPortrait(
  value: Record<string, unknown>,
  tryOn: Record<string, string>,
  owner: { pds: string; did: string },
): Promise<Portrait | null> {
  // A composited blob has nothing to layer onto, so an explicit `?try=` falls
  // through to the catalog and renders a speculative portrait instead.
  const cid = blobCid(value.avatar);
  if (cid && Object.keys(tryOn).length === 0) {
    const url = avatarBlobUrl(value.avatar, owner);
    if (url) return { kind: "blob", url, cid };
  }

  const resolved = await getAvatarCatalog();
  if (!resolved) return null;
  // A blob's own keys (`ref`, `size`, `mimeType`) are not slot ids. Spreading
  // them would silently resolve every slot to its default and pass that off as
  // the user's avatar, so the blob contributes nothing to the draw plan.
  const stored = cid ? {} : ((value.avatar ?? {}) as Record<string, unknown>);
  const layers = buildDrawPlan(
    resolved.catalog,
    { ...stored, ...tryOn },
    { pds: resolved.pds, did: resolved.did },
  );
  return layers.length > 0 ? { kind: "traits", layers, stored } : null;
}

export default async function RecordPage({
  params,
  searchParams,
}: PageProps<"/at/[actor]/[collection]/[rkey]">) {
  const resolved = await params;
  const raw = decodeParam(resolved.actor);
  const collection = decodeParam(resolved.collection);
  const rkey = decodeParam(resolved.rkey);
  const actor = normalizeActor(raw);
  if (!actor || !isNsid(collection) || !isRkey(rkey)) notFound();

  try {
    const identity = await loadIdentity(raw);
    const record = await loadRecord(
      identity.pds,
      identity.did,
      collection,
      rkey,
    );
    const created = tidToDate(rkey);
    const canonical = formatAtUri({
      actor: { type: "did", did: identity.did },
      collection,
      rkey,
    });

    const tryOn = parseTryOn((await searchParams).try);
    const portrait =
      collection === "lol.folk.profile"
        ? await renderPortrait(record.value, tryOn, {
            pds: identity.pds,
            did: identity.did,
          })
        : null;

    const display = displayActor(identity);
    const canonicalId = canonicalActor(identity);

    const badge = isBadgeCollection(collection)
      ? await loadBadge(collection, record.value, {
          pds: identity.pds,
          did: identity.did,
          uri: canonical,
          display,
        })
      : null;

    const rawJson = await preloadFile({
      file: {
        name: `${collection}/${rkey}.json`,
        contents: JSON.stringify(record.value, null, 2),
      },
      options: {
        theme: registerFolkYurei(),
        overflow: "wrap",
        stickyHeader: true,
      },
    });

    return (
      <PageShell>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@graph": [
              breadcrumbList([
                { name: display, path: repoHref(canonicalId) },
                {
                  name: collection,
                  path: collectionHref(canonicalId, collection),
                },
                {
                  name: rkey,
                  path: recordHref(canonicalId, collection, rkey),
                },
              ]),
              {
                "@type": "CreativeWork",
                "@id": absoluteUrl(recordHref(canonicalId, collection, rkey)),
                url: absoluteUrl(recordHref(canonicalId, collection, rkey)),
                name: `${collection} · ${rkey}`,
                identifier: canonical,
                encodingFormat: "application/json",
                additionalType: collection,
                ...(created ? { dateCreated: created.toISOString() } : {}),
                ...(summarizeRecord(record.value)
                  ? { abstract: summarizeRecord(record.value) }
                  : {}),
                author: {
                  "@type": "Person",
                  name: display,
                  identifier: identity.did,
                },
                isPartOf: {
                  "@type": "Collection",
                  name: collection,
                  url: absoluteUrl(collectionHref(canonicalId, collection)),
                },
              },
            ],
          }}
        />
        <Breadcrumbs actor={raw} collection={collection} rkey={rkey} />

        {portrait && (
          <>
            <SectionTitle>portrait</SectionTitle>
            <PortraitCard portrait={portrait} tryOn={tryOn} />
          </>
        )}

        {badge && (
          <>
            <SectionTitle>badge</SectionTitle>
            <BadgeCard badge={badge} />
          </>
        )}

        <SectionTitle>record</SectionTitle>
        <RecordJson {...rawJson} />

        <SectionTitle>identity</SectionTitle>
        <Card>
          <Fields>
            <Field label="at-uri">{canonical}</Field>
            <Field label="cid">{record.cid}</Field>
            {created && (
              <Field label="rkey time">{created.toISOString()}</Field>
            )}
          </Fields>
        </Card>
      </PageShell>
    );
  } catch (error) {
    const message =
      error instanceof AtprotoError ? error.message : "Unexpected failure";
    return (
      <PageShell>
        <Breadcrumbs actor={raw} collection={collection} rkey={rkey} />
        <ErrorMessage>{message}</ErrorMessage>
      </PageShell>
    );
  }
}
