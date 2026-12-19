/**
 * Structured data for crawlers. Values come from atproto repos we do not
 * control, so the payload is serialized with `<` escaped - a record field
 * containing `</script>` would otherwise close the tag and inject markup.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
