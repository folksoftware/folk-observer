import { DAY } from "./days";

// us-west: a day of one namespace replays in about 45 s. us-east took ten times that (2026-12-24).
const JETSTREAM =
  "wss://jetstream.us-west.bsky.network/xrpc/network.bsky.jetstream.subscribeEvents";

/** How far back the live socket replays, in seconds. */
export const LOOKBACK = 36 * 3600;

const TIMEOUT_MS = 150_000;

export type Commit = {
  did: string;
  collection: string;
  operation: "create" | "update" | "delete";
  rkey: string;
  /** ISO time Jetstream saw it. */
  time: string;
  /** Absent on deletes. */
  record?: Record<string, unknown>;
};

type Message = { payload: { $type: string } & Partial<Commit> };

const isCommit = (payload: Message["payload"]): payload is Message["payload"] & Commit =>
  payload.$type.endsWith("#commit");

/** Every write to `collections` (NSIDs or `a.b.*`) on a UTC day, which must lie within `LOOKBACK`. */
export function replayDay(collections: string[], day: number): Promise<Commit[]> {
  const query = new URLSearchParams([
    ...collections.map((c) => ["collections", c]),
    ["kinds", "commit"],
    ["cursor", String(day * 1_000_000)],
  ]);
  const socket = new WebSocket(`${JETSTREAM}?${query}`);
  const commits: Commit[] = [];
  const { promise, resolve, reject } = Promise.withResolvers<Commit[]>();
  const timer = setTimeout(() => reject(new Error("jetstream replay timed out")), TIMEOUT_MS);

  socket.addEventListener("close", ({ code, reason }) =>
    reject(new Error(`jetstream closed: ${code} ${reason}`)),
  );
  socket.addEventListener("message", ({ data }) => {
    const { payload } = JSON.parse(data as string) as Message;

    // Anything else says the replay is not what was asked for, such as a cursor moved forward.
    if (!isCommit(payload)) {
      reject(new Error(`jetstream sent ${data}`));

      return;
    }

    if (Date.parse(payload.time) / 1000 >= day + DAY) {
      resolve(commits);

      return;
    }

    commits.push(payload);
  });

  return promise.finally(() => {
    clearTimeout(timer);
    socket.close();
  });
}
