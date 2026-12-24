-- Idempotent. Apply with: psql "$SUPABASE_CONNECTION_STRING" -f db/schema.sql
-- A column added to an existing table also needs `add column if not exists`.
-- Tables live outside `public`, so the Supabase Data API never exposes them.
create schema if not exists observer;
revoke all on schema observer from public, anon, authenticated;

-- Distinct accounts that wrote under a namespace on a UTC day, estimated by
-- UFOs. Only complete days are stored, so rows never change.
create table if not exists observer.namespace_activity (
  namespace text not null,
  day date not null,
  accounts integer not null,
  primary key (namespace, day)
);

-- Writes per child of a namespace on a UTC day (the next NSID level: a
-- collection or a prefix), from the same UFOs response as namespace_activity.
-- Only children with writes have rows. Writes add up to the namespace's total;
-- accounts do not.
create table if not exists observer.child_activity (
  namespace text not null,
  day date not null,
  child text not null,
  collection boolean not null,
  accounts integer not null,
  creates integer not null,
  updates integer not null,
  deletes integer not null,
  primary key (namespace, day, child)
);

-- Distinct accounts that wrote under a namespace over `days` UTC days ending
-- with `day` (WAU, MAU, ...), estimated by UFOs. Daily rows cannot give this:
-- an account active on several days counts once. Rows never change.
create table if not exists observer.namespace_window (
  namespace text not null,
  day date not null,
  days integer not null,
  accounts integer not null,
  primary key (namespace, day, days)
);

-- at-store listings that own a namespace, with the namespaces the collector
-- assigned. Replaced at the end of each complete run.
create table if not exists observer.app (
  uri text primary key,
  name text not null,
  type text not null check (type in ('app', 'game')),
  url text,
  handle text,
  namespaces text[] not null,
  -- at-store's `iconUrl` as given; readers pick the size.
  icon text,
  -- at-store's `heroImageUrl`: a banner, usually OG-sized.
  hero text,
  -- DID of `handle`, the app's own account.
  did text,
  tagline text,
  -- at-store's ecosystem name, then its genre tags.
  category text,
  tags text[] not null default '{}',
  rating real,
  reviews integer not null default 0,
  links text[] not null default '{}',
  listed_at timestamptz
);

alter table observer.app add column if not exists hero text;

-- Every at-store app and game listing, a row on each day a tracked field
-- changed (the first row: first seen). `listed` false: at-store stopped
-- returning it; other fields null. `namespaces` as assigned that day.
create table if not exists observer.listing_history (
  uri text not null,
  day date not null,
  listed boolean not null,
  rating double precision,
  reviews integer,
  namespaces text[],
  -- OAuth scope the app requests.
  scope text,
  primary key (uri, day)
);

-- Bluesky followers of an app's own account at the end of a UTC day. Each run
-- stores the AppView count; an account's first run also reconstructs the days
-- before from Constellation follow records (src/lib/apps/followers.ts).
create table if not exists observer.account_followers (
  did text not null,
  day date not null,
  followers integer not null,
  primary key (did, day)
);

-- Tangled's dashboard (src/lib/apps/tangled/). Its repositories are accounts
-- too; these are the people who wrote on a UTC day.
create table if not exists observer.tangled_person (
  day date not null,
  did text not null,
  -- The oldest date on the records written that day, which records moved from
  -- sh.tangled kept: the earliest over all days is when the person joined.
  joined date,
  -- Its profile says it is an organization: not counted.
  org boolean not null default false,
  primary key (day, did)
);

alter table observer.tangled_person add column if not exists joined date;
alter table observer.tangled_person add column if not exists org boolean not null default false;

-- Issues and pull requests, latest state.
create table if not exists observer.tangled_ticket (
  repo text not null,
  number text not null,
  -- Else an issue.
  pull boolean not null,
  -- open, closed or completed (merged).
  state text not null,
  -- DID of who opened it.
  author text,
  opened_at timestamptz not null,
  -- Null while open, and when first seen already resolved (moved from sh.tangled).
  resolved_at timestamptz,
  seen_at timestamptz not null,
  primary key (repo, number)
);

-- Repositories, from their manifests.
create table if not exists observer.tangled_repo (
  did text primary key,
  owner text not null,
  name text not null,
  created_at timestamptz not null,
  -- Has a CI runner.
  ci boolean not null,
  -- The host it was imported from, such as github.com, `fork` or null.
  source text,
  seen_at timestamptz not null
);

-- The server an account lives on, from its DID document when first seen: a knot
-- for a repository, a PDS for a person. Null when it does not resolve.
create table if not exists observer.tangled_host (
  did text primary key,
  host text
);

create table if not exists observer.tangled_star (
  did text not null,
  rkey text not null,
  repo text not null,
  created_at timestamptz not null,
  primary key (did, rkey)
);
