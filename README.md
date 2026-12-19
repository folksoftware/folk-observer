# folk.observer

Live at [folk.observer](https://folk.observer).

**Apps.** Atmosphere apps ranked by WAU, MAU and 90-day active accounts: accounts that wrote records under the app's namespace. Counts from [UFOs](https://ufos.microcosm.blue), apps from [at-store](https://atstore.fyi).

**FOLK.** A browser for [FOLK](https://folk.lol) atproto records, read from the PDS that holds them.

### Install

Node 24, pnpm, Supabase Postgres (session pooler URL).

```sh
pnpm install
# -- .env.local: SUPABASE_CONNECTION_STRING, CRON_SECRET
psql "$SUPABASE_CONNECTION_STRING" -f db/schema.sql
pnpm dev
```

```sh
# -- collect apps data; the first run backfills 180 days
curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/apps
```

### Routes

- `/` - apps ranking (MAU); `/apps[/7d|/90d][/page/n]`
- `/apps/[namespace]`, `/apps/[namespace]/repo` - one app
- `/api/apps` - ranking JSON
- `/folk` - search; `/folk?faaah` - artist mode
- `/player/[actor]` - one player
- `/at/[actor][/collection][/rkey]` - repo browser

### Deploy

Vercel, with `SUPABASE_CONNECTION_STRING` and `CRON_SECRET`. The collector runs daily at 04:00 UTC (`vercel.json`). `pnpm build` reads the database.

### License

Copyright © 2026 [Folk Software](https://folk.software). MIT - see [`LICENSE`](LICENSE).
<small>Except the [fonts](src/fonts/README.md) (OFL 1.1) and [cursors](public/cursor), borrowed from [tonsky](https://tonsky.me/).</small>
