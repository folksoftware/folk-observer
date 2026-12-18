const HEADERS = {
  "user-agent": "folk.observer (+https://folk.observer)",
  accept: "application/json",
};
const ATTEMPTS = 3;

/** Query parameters: undefined ones are left out, arrays repeat the key. */
export type Params = Record<string, string | string[] | undefined>;

const query = (params: Params) =>
  new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) =>
      value === undefined ? [] : [value].flat().map((v) => [key, v]),
    ),
  );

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
    throw new Error(`GET ${url} failed: ${res?.status}`);
  }

  await sleep(2000 * attempt);

  return fetchJson(url, attempt + 1);
}

export const getJson = <T>(base: string, params: Params = {}) =>
  fetchJson<T>(`${base}?${query(params)}`, 1);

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
