"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { playerHref, repoHref } from "@/lib/links";
import styles from "./search-form.module.css";

const TYPEAHEAD_URL =
  "https://public.api.bsky.app/xrpc/app.bsky.actor.searchActorsTypeahead";

const MIN_QUERY = 3;
const MAX_SUGGESTIONS = 5;
const DEBOUNCE_MS = 200;

type Actor = {
  did: string;
  handle: string;
  displayName?: string;
  avatar?: string;
};

function handlePrefix(input: string): string | null {
  const value = input.trim().replace(/^@/, "");
  if (!value) return null;
  if (value.startsWith("at://") || value.startsWith("did:")) return null;
  // A slash means they're partway through pasting a URI, not typing a name.
  if (value.includes("/")) return null;
  return value;
}

/**
 * The lookup box. `action` is the caller's server action, which resolves the
 * input and redirects - this component never sees the result.
 */
export function SearchForm({
  action,
  placeholder = "handle, did, or at:// uri",
  submitLabel = "observe",
  destination = "repo",
}: {
  action: (formData: FormData) => void | Promise<void>;
  /** Artists get plain language here; the parser accepts the same input. */
  placeholder?: string;
  submitLabel?: string;
  /** Where a picked suggestion goes - must match what `action` would choose. */
  destination?: "repo" | "player";
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [actors, setActors] = useState<Actor[]>([]);
  // Escape or clicking away hides the list without clearing what was typed.
  const [dismissed, setDismissed] = useState(false);

  const hrefFor = destination === "player" ? playerHref : repoHref;

  useEffect(() => {
    const prefix = handlePrefix(query);
    if (dismissed || !prefix || prefix.length < MIN_QUERY) {
      setActors([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `${TYPEAHEAD_URL}?q=${encodeURIComponent(prefix)}&limit=${MAX_SUGGESTIONS}`,
          { signal: controller.signal },
        );
        if (!res.ok) return;
        const data = await res.json();
        setActors(
          Array.isArray(data?.actors)
            ? data.actors.slice(0, MAX_SUGGESTIONS)
            : [],
        );
      } catch {
        // A failed lookup just leaves the plain free-text field - nothing to report.
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, dismissed]);

  const prefetch = (handle: string) => router.prefetch(hrefFor(handle));

  return (
    <form
      action={action}
      className={styles.form}
      onBlur={(event) => {
        // Only collapse when focus leaves the form entirely - tabbing from the
        // input into the list must not close the thing being tabbed into.
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setDismissed(true);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setDismissed(true);
      }}
    >
      <input
        className={styles.input}
        name="q"
        placeholder={placeholder}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setDismissed(false);
        }}
        onFocus={() => setDismissed(false)}
      />
      <Button variant="secondary" type="submit">
        {submitLabel}
      </Button>

      {actors.length > 0 && (
        <ul className={styles.suggestions} aria-label="matching accounts">
          {actors.map((actor) => (
            <li key={actor.did}>
              <Link
                className={styles.suggestion}
                href={hrefFor(actor.handle)}
                prefetch={false}
                onPointerEnter={() => prefetch(actor.handle)}
                onFocus={() => prefetch(actor.handle)}
              >
                {actor.avatar ? (
                  // biome-ignore lint/performance/noImgElement: see above
                  <img
                    className={styles.avatar}
                    src={actor.avatar}
                    alt=""
                    width={22}
                    height={22}
                    loading="lazy"
                  />
                ) : (
                  <span className={styles.avatar} aria-hidden="true" />
                )}
                <span className={styles.handle}>{actor.handle}</span>
                {actor.displayName && (
                  <span className={styles.displayName}>
                    {actor.displayName}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
