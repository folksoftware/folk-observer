/**
 * Structured data for crawlers. Values come from atproto repos we do not
 * control, so the payload is serialized with `<` escaped - a record field
 * containing `</script>` would otherwise close the tag and inject markup.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD has no element-based alternative, and the payload is escaped on the next line.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
