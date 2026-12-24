import { unstable_cache } from "next/cache";
import { resolveActor } from "@/lib/atproto/resolve";
import { sql } from "@/lib/db";
import { DAY, unixDay } from "../days";
import type { Range } from "../range";
import { USAGE_TAG } from "../usage";

// The first full day after 1.0 moved everything to `org.tangled` and made repositories accounts.
const FIRST_DAY = "2026-10-30";
const TOP_REPOS = 20;
const TOP_HOSTS = 4;

// Servers whose accounts are all AI agents, by their own word. Agents on ordinary accounts pass for people.
const AGENT_HOSTS = ["pds.did.bot"];

/** Null on days that are not stored: they are gaps, not zeros. */
type Day = {
  day: string;
  /** Repositories pushed to: UFOs' count, so always there. */
  pushed: number;
  /** New repositories made on Tangled, forks included, and brought from another host. */
  created: number | null;
  imported: number | null;
  /** Pull requests opened. The others are not all people: two opened 32 and 46 a day in Nov 2026. */
  byOthers: number | null;
  byAgents: number | null;
  /** People active on the day they joined, and on any later one. */
  fresh: number | null;
  returning: number | null;
};

type Metric = Exclude<keyof Day, "day">;

export type TangledRepo = {
  did: string;
  name: string;
  /** The owner's handle; null when it does not resolve. */
  owner: string | null;
  /** Over the range: people who opened issues or pull requests, pull requests by anyone, new stars. */
  contributors: number;
  pulls: number;
  merged: number;
  stars: number;
};

/** Where repositories or people live, now. */
export type Hosting = {
  top: { host: string; count: number }[];
  /** All servers, and what the ones not in `top` hold. */
  servers: number;
  rest: number;
};

export type TangledDetail = {
  days: number[];
  daily: Record<Metric, (number | null)[]>;
  repos: TangledRepo[];
  hosting: { repos: Hosting; people: Hosting };
};

const handleOf = (did: string) =>
  resolveActor({ type: "did", did }).then(
    (identity) => identity.handle,
    () => null,
  );

const AGENT = sql`select did from observer.tangled_host where host = any(${AGENT_HOSTS}::text[])`;

/** Everyone but organizations and known agents, with the day they joined. */
const PERSON = sql`
  select did, min(joined) as joined from observer.tangled_person
  where did not in (${AGENT})
  group by did having not bool_or(org)
`;

const loadDays = (through: string, range: Range) => sql<Day[]>`
  with days as (
    select d::date as day from generate_series(
      greatest(${FIRST_DAY}::date, ${through}::date - ${range - 1}::int),
      ${through}::date, interval '1 day'
    ) d
  ), person as materialized (${PERSON}), repo as materialized (
    select (created_at at time zone 'utc')::date as day,
      coalesce(source <> 'fork', false) as imported
    from observer.tangled_repo
  ), pull as materialized (
    select (opened_at at time zone 'utc')::date as day,
      coalesce(author in (${AGENT}), false) as agent
    from observer.tangled_ticket where pull
  ), active as (
    select day, count(*) filter (where day <= person.joined)::int as fresh,
      count(*) filter (where day > person.joined)::int as returning
    from observer.tangled_person join person using (did)
    group by 1
  )
  select days.day::text, active.fresh, active.returning,
    coalesce(git.accounts, 0) as pushed, counts.*
  from days
  left join active using (day)
  left join lateral (
    select
      (select count(*)::int from repo where day = days.day and not imported) as created,
      (select count(*)::int from repo where day = days.day and imported) as imported,
      (select count(*)::int from pull where day = days.day and not agent) as "byOthers",
      (select count(*)::int from pull where day = days.day and agent) as "byAgents"
  ) counts on active.day is not null
  -- A repository writes its git refs on every push.
  left join observer.child_activity git
    on git.day = days.day and git.namespace = 'org.tangled' and git.child = 'org.tangled.git'
  order by days.day
`;

const loadRepos = (since: Date) => sql<(TangledRepo & { ownerDid: string })[]>`
  select r.did, r.name, r.owner as "ownerDid", t.contributors, t.pulls, t.merged,
    (select count(distinct s.did)::int from observer.tangled_star s
      where s.repo = r.did and s.created_at >= ${since}) as stars
  from (
    select repo, count(distinct author) filter (where author not in (${AGENT}))::int as contributors,
      count(*) filter (where pull)::int as pulls,
      count(*) filter (where pull and state = 'completed')::int as merged
    from observer.tangled_ticket
    where opened_at >= ${since}
    group by repo
  ) t
  join observer.tangled_repo r on r.did = t.repo
  order by t.contributors desc, t.pulls desc, r.did
  limit ${TOP_REPOS}
`;

/** Bluesky's many PDSes count as one server. */
async function loadHosting(kind: "repos" | "people"): Promise<Hosting> {
  const accounts = kind === "repos" ? sql`select did from observer.tangled_repo` : PERSON;
  const hosts = await sql<{ host: string; count: number }[]>`
    select case when host like '%.host.bsky.network' then 'bsky.network' else host end as host,
      count(*)::int as count
    from (${accounts}) account
    join observer.tangled_host using (did)
    where host is not null
    group by 1
    order by count desc, 1
  `;

  return {
    top: hosts.slice(0, TOP_HOSTS),
    servers: hosts.length,
    rest: hosts.slice(TOP_HOSTS).reduce((total, h) => total + h.count, 0),
  };
}

/** What Tangled's dashboard shows over a range, through the usage snapshot's last day (`YYYY-MM-DD`). */
export const getTangled = unstable_cache(
  async (through: string, range: Range): Promise<TangledDetail> => {
    const days = await loadDays(through, range);
    const since = new Date((unixDay(through) - (range - 1) * DAY) * 1000);
    const repos = await loadRepos(since);
    const owners = await Promise.all(repos.map((r) => handleOf(r.ownerDid)));
    const values = (key: Metric) => days.map((d) => d[key]);

    return {
      days: days.map((d) => unixDay(d.day)),
      daily: {
        pushed: values("pushed"),
        created: values("created"),
        imported: values("imported"),
        byOthers: values("byOthers"),
        byAgents: values("byAgents"),
        fresh: values("fresh"),
        returning: values("returning"),
      },
      repos: repos.map(({ ownerDid: _, ...repo }, i) => ({ ...repo, owner: owners[i] ?? null })),
      hosting: { repos: await loadHosting("repos"), people: await loadHosting("people") },
    };
  },
  ["tangled-detail"],
  { tags: [USAGE_TAG] },
);
