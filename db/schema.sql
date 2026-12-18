-- Idempotent. Apply with: psql "$SUPABASE_CONNECTION_STRING" -f db/schema.sql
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

-- at-store listings that own a namespace, with the namespaces the collector
-- assigned. Replaced at the end of each complete run.
create table if not exists observer.app (
  uri text primary key,
  name text not null,
  type text not null check (type in ('app', 'game')),
  url text,
  handle text,
  namespaces text[] not null
);
-- Added after the first deploy.
alter table observer.app
  -- at-store's `iconUrl` as given; readers pick the size.
  add column if not exists icon text,
  -- DID of `handle`, the app's own account.
  add column if not exists did text,
  add column if not exists tagline text,
  -- at-store's ecosystem name, then its genre tags.
  add column if not exists category text,
  add column if not exists tags text[] not null default '{}',
  add column if not exists rating real,
  add column if not exists reviews integer not null default 0,
  add column if not exists links text[] not null default '{}',
  add column if not exists listed_at timestamptz;

-- Bluesky followers of an app's own account at the end of a UTC day. Each run
-- stores the AppView count; an account's first run also reconstructs the days
-- before from Constellation follow records (src/lib/apps/followers.ts).
create table if not exists observer.account_followers (
  did text not null,
  day date not null,
  followers integer not null,
  primary key (did, day)
);
