/**
 * Tangled's records as database rows. Every repository is an account of its own
 * and writes its manifest, git refs, issues and pull requests; people write the
 * rest. `x-tngl-editor` names the person behind a repository's write.
 */
import type { Commit } from "../jetstream";

export const TANGLED = "org.tangled";

/** What only people write. A collection Tangled adds has to be added here to count. */
const PEOPLE_COLLECTIONS = new Set(
  [
    "actor.profile",
    "feed.star",
    "feed.subscription",
    "graph.attestation",
    "graph.follow",
    "graph.vouch",
    "key.sshKey",
    "org.memberAcceptance",
    "repo.declaration",
    "snippet.string",
  ].map((name) => `${TANGLED}.${name}`),
);

type Ticket = {
  createdAt: string;
  state: string;
  /** Pull requests only. */
  targetBranch?: string;
  "x-tngl-editor"?: string;
};

type Manifest = {
  createdAt: string;
  declaration: { name: string; owner: string };
  /** The CI runner. */
  spindle?: string;
  source?: { uri?: string };
};

/** The fields read of any record people write; `isOrganization` is the profile's. */
type Profile = { createdAt: string; isOrganization: boolean };

type Star = { createdAt: string; subject: { identity?: string } };

export type TicketRow = {
  repo: string;
  number: string;
  pull: boolean;
  /** `completed` is merged. */
  state: string;
  author: string | null;
  opened_at: Date;
  /** Null while open, and for tickets first seen already resolved. */
  resolved_at: Date | null;
  seen_at: Date;
};

export type RepoRow = {
  did: string;
  owner: string;
  name: string;
  created_at: Date;
  ci: boolean;
  /** The host it was imported from, `fork`, or null. */
  source: string | null;
  seen_at: Date;
};

export type StarRow = { did: string; rkey: string; repo: string; created_at: Date };

export type PersonRow = {
  did: string;
  /** `YYYY-MM-DD` of the oldest record written; the day itself for undated ones. */
  joined: string;
  org: boolean;
};

export type TangledRows = {
  people: PersonRow[];
  tickets: TicketRow[];
  repos: RepoRow[];
  stars: StarRow[];
  deletedTickets: { repo: string; number: string }[];
  deletedStars: { did: string; rkey: string }[];
};

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

const keyOf = (c: Commit) => `${c.did}/${c.rkey}`;

/** `createdAt` is written by clients: an unreadable one gives way to the commit's time. */
const dateOr = (createdAt: string, time: string) => {
  const date = new Date(createdAt);

  return Number.isNaN(date.getTime()) ? new Date(time) : date;
};

/** Accounts that wrote what only people write, one row each. */
function personRows(commits: Commit[]): PersonRow[] {
  const people = new Map<string, PersonRow>();

  for (const { did, collection, time, record } of commits) {
    if (PEOPLE_COLLECTIONS.has(collection)) {
      const { createdAt, isOrganization } = (record ?? {}) as Partial<Profile>;
      const written = isoDate(dateOr(createdAt ?? "", time));
      const before = people.get(did);

      people.set(did, {
        did,
        // A date ahead of the commit is a wrong clock.
        joined: [
          written,
          isoDate(new Date(time)),
          before?.joined ?? written,
        ].toSorted()[0] as string,
        org: before?.org || isOrganization === true,
      });
    }
  }

  return [...people.values()];
}

function ticketRow(commit: Commit, before: TicketRow | undefined): TicketRow {
  const { createdAt, state, targetBranch, "x-tngl-editor": editor } = commit.record as Ticket;
  const seen = new Date(commit.time);
  const resolved = commit.operation === "update" && state !== "open" ? seen : null;

  return {
    repo: commit.did,
    number: commit.rkey,
    pull: targetBranch !== undefined,
    state,
    author: before?.author ?? editor ?? null,
    opened_at: dateOr(createdAt, commit.time),
    resolved_at: before?.state === state ? before.resolved_at : resolved,
    seen_at: seen,
  };
}

/** Imports name a URL, forks the other repository's DID. */
const sourceOf = ({ uri }: { uri?: string }) =>
  uri === undefined ? "fork" : (URL.parse(uri)?.hostname ?? "unknown");

function repoRow(commit: Commit): RepoRow {
  const { createdAt, declaration, spindle, source } = commit.record as Manifest;

  return {
    did: commit.did,
    owner: declaration.owner,
    name: declaration.name,
    created_at: dateOr(createdAt, commit.time),
    ci: spindle !== undefined,
    source: source ? sourceOf(source) : null,
    seen_at: new Date(commit.time),
  };
}

const deletedOf = (commits: Commit[], kept: Map<string, unknown>) =>
  commits.filter((c) => c.operation === "delete" && !kept.has(keyOf(c)));

/** The state a run of commits, oldest first, leaves behind: one row per record. */
export function tangledRows(commits: Commit[]): TangledRows {
  const of = (name: string) => commits.filter((c) => c.collection === `${TANGLED}.${name}`);
  const tickets = new Map<string, TicketRow>();
  const stars = new Map<string, StarRow>();
  const repos = new Map<string, RepoRow>();

  for (const commit of of("track.ticket")) {
    const key = keyOf(commit);

    if (commit.operation === "delete") {
      tickets.delete(key);
    } else {
      tickets.set(key, ticketRow(commit, tickets.get(key)));
    }
  }

  for (const commit of of("feed.star")) {
    const { did, rkey, time } = commit;
    const { createdAt, subject } = (commit.record ?? {}) as Partial<Star>;

    if (commit.operation === "delete") {
      stars.delete(keyOf(commit));
    } else if (subject?.identity) {
      // Other subjects are records, such as snippets.
      const created = dateOr(createdAt ?? "", time);

      stars.set(keyOf(commit), { did, rkey, repo: subject.identity, created_at: created });
    }
  }

  for (const commit of of("repo.manifest")) {
    if (commit.operation !== "delete") {
      repos.set(commit.did, repoRow(commit));
    }
  }

  return {
    people: personRows(commits),
    tickets: [...tickets.values()],
    repos: [...repos.values()],
    stars: [...stars.values()],
    deletedTickets: deletedOf(of("track.ticket"), tickets).map((c) => ({
      repo: c.did,
      number: c.rkey,
    })),
    deletedStars: deletedOf(of("feed.star"), stars).map((c) => ({ did: c.did, rkey: c.rkey })),
  };
}
