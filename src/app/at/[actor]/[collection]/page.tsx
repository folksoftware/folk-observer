import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { List, Row, RowNote } from "@/components/ui/list";
import { EmptyState, ErrorMessage } from "@/components/ui/message";
import { PageShell } from "@/components/ui/page-shell";
import { SectionTitle } from "@/components/ui/section-title";
import {
  canonicalActor,
  displayActor,
  loadIdentity,
  loadRecords,
} from "@/lib/atproto/cached";
import { isFolkCollection } from "@/lib/atproto/repo";
import { AtprotoError } from "@/lib/atproto/resolve";
import { isNsid, normalizeActor, tidToDate } from "@/lib/atproto/uri";
import { breadcrumbList } from "@/lib/jsonld";
import { collectionHref, decodeParam, recordHref, repoHref } from "@/lib/links";
import { absoluteUrl, plural, truncate } from "@/lib/seo";

export async function generateMetadata({
  params,
}: PageProps<"/at/[actor]/[collection]">): Promise<Metadata> {
  const resolved = await params;
  const raw = decodeParam(resolved.actor);
  const collection = decodeParam(resolved.collection);

  if (!isNsid(collection)) {
    return { title: collection, robots: { index: false, follow: false } };
  }

  let identity: Awaited<ReturnType<typeof loadIdentity>>;
  try {
    identity = await loadIdentity(raw);
  } catch {
    return { title: collection, robots: { index: false, follow: false } };
  }

  const display = displayActor(identity);
  const canonical = collectionHref(canonicalActor(identity), collection);

  let count: number | null = null;
  try {
    const { records } = await loadRecords(
      identity.pds,
      identity.did,
      collection,
      100,
    );
    count = records.length;
  } catch {
    // A listRecords failure still leaves a describable, linkable collection.
  }

  const description =
    count === null
      ? `The ${collection} collection in the atproto repo of ${display}.`
      : `${count === 100 ? "100+ records" : plural(count, "record")} of type ${collection} in the atproto repo of ${display}.`;

  return {
    title: `${collection} — ${display}`,
    description: truncate(description),
    alternates: { canonical },
    // Non-FOLK collections mirror other apps' data; linkable, not index-worthy.
    robots: isFolkCollection(collection)
      ? undefined
      : { index: false, follow: true },
    openGraph: {
      type: "website",
      url: canonical,
      title: `${collection} — ${display}`,
      description: truncate(description),
    },
  };
}

export default async function CollectionPage({
  params,
}: PageProps<"/at/[actor]/[collection]">) {
  const resolved = await params;
  const raw = decodeParam(resolved.actor);
  const collection = decodeParam(resolved.collection);
  const actor = normalizeActor(raw);
  if (!actor || !isNsid(collection)) notFound();

  try {
    const identity = await loadIdentity(raw);
    const { records } = await loadRecords(
      identity.pds,
      identity.did,
      collection,
      100,
    );
    const display = displayActor(identity);
    const canonicalId = canonicalActor(identity);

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
              ]),
              {
                "@type": "ItemList",
                name: `${collection} records held by ${display}`,
                numberOfItems: records.length,
                itemListOrder: "https://schema.org/ItemListUnordered",
                itemListElement: records.map((record, index) => {
                  const key = record.uri.split("/").pop() ?? "";
                  return {
                    "@type": "ListItem",
                    position: index + 1,
                    name: key,
                    url: absoluteUrl(recordHref(canonicalId, collection, key)),
                  };
                }),
              },
            ],
          }}
        />
        <Breadcrumbs actor={raw} collection={collection} />
        <SectionTitle count={records.length}>records</SectionTitle>
        {records.length === 0 ? (
          <EmptyState>No records in this collection.</EmptyState>
        ) : (
          <List>
            {records.map((record) => {
              const rkey = record.uri.split("/").pop() ?? "";
              const created = tidToDate(rkey);
              return (
                <Row key={record.uri} href={recordHref(raw, collection, rkey)}>
                  <span>{rkey}</span>
                  {created && (
                    <RowNote>{created.toISOString().slice(0, 10)}</RowNote>
                  )}
                </Row>
              );
            })}
          </List>
        )}
      </PageShell>
    );
  } catch (error) {
    const message =
      error instanceof AtprotoError ? error.message : "Unexpected failure";
    return (
      <PageShell>
        <Breadcrumbs actor={raw} collection={collection} />
        <ErrorMessage>{message}</ErrorMessage>
      </PageShell>
    );
  }
}
