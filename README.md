# folk.observer

Two views of the Atmosphere, live at [folk.observer](https://folk.observer).

**Apps.** Atmosphere apps ranked by daily active accounts: accounts that wrote a record under the app's namespace that day, as estimated by [UFOs](https://ufos.microcosm.blue). Apps and their namespaces come from [at-store](https://atstore.fyi) listings. A daily job stores the counts in Postgres; each app gets a page with its listing, usage chart, followers and latest records.

**FOLK.** A browser for [FOLK](https://folk.lol) atproto records. Resolve a handle, DID or `at://` URI and inspect its repo, collections, records and identity, read straight from the PDS that holds them. Artist mode (`/folk?faaah`) shows only the player: avatar, name, and the badges carrying a valid folk.lol attestation.

### Install

Requires Node 20.9+, pnpm and a Supabase Postgres (session pooler URL).

```sh
pnpm install
# -- .env.local: SUPABASE_CONNECTION_STRING, CRON_SECRET
psql "$SUPABASE_CONNECTION_STRING" -f db/schema.sql
pnpm dev
```

```sh
# -- fill the ranking; the first run backfills 180 days
curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/apps
```

### Routes

- `/` - apps ranking, 30 days; `/apps[/7d|/90d][/page/n]` for other ranges and pages
- `/apps/[namespace]` - one app: listing, daily active accounts, followers, recent records
- `/apps/[namespace]/repo` - the app account's repo
- `/api/apps` - the ranking as JSON
- `/folk` - search a handle, DID or `at://` URI; `/folk?faaah` for artist mode
- `/player/[actor]` - one player: avatar, name, badges
- `/at/[actor]`, `/at/[actor]/[collection]`, `/at/[actor]/[collection]/[rkey]` - repo, collection, record

### Deploy

Vercel. Set `SUPABASE_CONNECTION_STRING` and `CRON_SECRET` in the project env; `vercel.json` runs the collector daily at 04:00 UTC. `pnpm build` reads the database too.

### License

Copyright © 2026 [Folk Software](https://folk.software). MIT - see [`LICENSE`](LICENSE).
<small>Except the [fonts](src/fonts/README.md) (OFL 1.1) and [cursors](public/cursor), borrowed from [tonsky](https://tonsky.me/).</small>
