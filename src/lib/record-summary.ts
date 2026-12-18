import type { RecordValue } from "./atproto/repo";
import { truncate } from "./seo";

/**
 * Fields most lexicons use for the human-readable part of a record, best first.
 * Nothing here is guaranteed: values come from arbitrary repos, so every hit is
 * treated as untrusted text and trimmed before it reaches a meta tag.
 */
const PREFERRED_FIELDS = [
  "text",
  "displayName",
  "name",
  "title",
  "description",
  "summary",
  "content",
  "caption",
  "label",
] as const;

/** A short line describing a record, or null when nothing readable is present. */
export function summarizeRecord(value: RecordValue): string | null {
  for (const field of PREFERRED_FIELDS) {
    const candidate = value[field];

    if (typeof candidate === "string" && candidate.trim()) {
      return truncate(candidate, 140);
    }
  }

  return null;
}

/** Field names worth advertising when the record has no prose in it. */
export function recordFields(value: RecordValue, max = 6): string[] {
  return Object.keys(value)
    .filter((key) => key !== "$type")
    .slice(0, max);
}
