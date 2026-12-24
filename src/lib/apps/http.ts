const HEADERS = {
  "user-agent": "folk.observer (+https://folk.observer)",
  accept: "application/json",
};
const ATTEMPTS = 3;

/** Query parameters: undefined ones are left out, arrays repeat the key. */
export type Params = Record<string, string | string[] | undefined>;

function withQuery(base: string, params: Params) {
  const query = new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) =>
      value === undefined ? [] : [value].flat().map((v) => [key, v]),
    ),
  );

  // Some servers answer a bare `?` with another page.
  return query.size > 0 ? `${base}?${query}` : base;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Retries network errors, 429 and 5xx with backoff; anything else fails the run.
async function fetchJson<T>(url: string, attempt: number): Promise<T> {
  const res = await fetch(url, {
    headers: HEADERS,
    signal: AbortSignal.timeout(30_000),
  }).catch((error: unknown) => {
    if (attempt >= ATTEMPTS) {
      throw error;
    }

    return null;
  });

  if (res?.ok) {
    return (await res.json()) as T;
  }

  const retryable = !res || res.status === 429 || res.status >= 500;

  if (!retryable || attempt >= ATTEMPTS) {
    throw new Error(`GET ${url} failed: ${res?.status}`, { cause: res?.status });
  }

  // A rate-limited host says when its window resets.
  const retryAfter = (Number(res?.headers.get("retry-after")) || 0) * 1000;

  await sleep(Math.max(retryAfter, 2000 * attempt));

  return fetchJson(url, attempt + 1);
}

/** Fails with the HTTP status, if the server answered, as the error's `cause`. */
export const getJson = <T>(base: string, params: Params = {}) =>
  fetchJson<T>(withQuery(base, params), 1);

/** Every page's items, following cursors until a page returns none. */
export async function paginate<T>(
  fetchPage: (cursor: string | undefined) => Promise<{ items: T[]; cursor?: string | null }>,
): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | undefined;

  do {
    // oxlint-disable-next-line no-await-in-loop -- pages follow each other
    const page = await fetchPage(cursor);

    items.push(...page.items);
    cursor = page.cursor ?? undefined;
  } while (cursor);

  return items;
}

export async function mapPool<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = [];
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;

      // oxlint-disable-next-line no-await-in-loop -- a worker takes the next item when done
      results[i] = await fn(items[i] as T);
    }
  };

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));

  return results;
}
