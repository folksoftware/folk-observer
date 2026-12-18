# folk.observer

An observer for FOLK atproto records. Resolve a handle, DID, or `at://` URI and
inspect every collection, record, and identity behind it — read straight from
the atproto repos that hold them.

A nerd/artist switch sits next to the wordmark. Nerd is the view described
above. Artist keeps the title and the search box and answers with the player
alone — avatar, name, badges — no collections, trees, or raw JSON. The mode
lives in the URL, so every view stays shareable and statically rendered.

Badge awards live in the player's own repo, so the artist view shows only those
carrying a valid attestation from folk.lol's `#attestations` key over that exact
record in that exact repo. The nerd view shows every award and labels it
`folk signed`, `unsigned`, or `other issuer`.

## Development

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

## Routes

- `/` - Atmosphere apps ranked by daily active accounts over 30 days
- `/apps[/7d|/90d][/page/n]` - the other ranges (7, 90 days) and pages; `/apps`
  redirects to `/`
- `/apps/[namespace]` - one app: listing, daily active accounts, followers of
  its account, recent records
- `/apps/[namespace]/repo` - the app account's repo, as `/at/[actor]` shows it
- `/api/apps` - the ranking data as JSON
- `/folk` - search for a handle, DID, or `at://` URI
- `/folk?faaah` - the same search, stripped to the player it finds
- `/player/[actor]` - one player: avatar, name, badges, nothing technical
- `/at/[actor]` - repo overview
- `/at/[actor]/[collection]` - records in a collection
- `/at/[actor]/[collection]/[rkey]` - a single record

## Apps ranking

A daily Vercel schedule (`vercel.json`) POSTs `/api/cron/apps`, which reads the
at-store directory and stores raw data in Postgres (Supabase): UFOs counts for
namespace-days not yet stored, the app registry, and follower counts of the
apps' own accounts. Pages and `/api/apps`
aggregate on read through the Next data cache, revalidated after each run. Code
in `src/lib/apps/`, schema in `db/schema.sql`.

Env:

- `SUPABASE_CONNECTION_STRING` - session pooler URI
  (`postgres.<ref>@aws-0-<region>.pooler.supabase.com:5432`), needed at build
- `CRON_SECRET` - Production only, so preview deployments never collect

Run the collector by hand with
`curl -X POST -H "Authorization: Bearer $CRON_SECRET" <origin>/api/cron/apps`.

## Stack

Next.js · React · TS · Biome · `@pierre/diffs` · `@pierre/trees`

## License

MIT - see [`LICENSE`](LICENSE).

The bundled Commit Mono font is not covered by that: it is licensed separately
under the SIL Open Font License 1.1, see [`src/fonts/LICENSE`](src/fonts/LICENSE).

The cursor set in [`public/cursor`](public/cursor) is not covered either. It was
copied from [tonsky](https://tonsky.me/) without any permission whatsoever, and
i hope he doesn't mind.
