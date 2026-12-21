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
-- accounts do not. Days stored before 2026-12-21 have none.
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
