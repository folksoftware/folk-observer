# folk.observer

An observer for FOLK atproto records. Resolve a handle, DID, or `at://` URI and
inspect every collection, record, and identity behind it — read straight from
the atproto repos that hold them.

## Development

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

## Routes

- `/` - search for a handle, DID, or `at://` URI
- `/at/[actor]` - repo overview
- `/at/[actor]/[collection]` - records in a collection
- `/at/[actor]/[collection]/[rkey]` - a single record

## Stack

Next.js · React · TS · Biome · `@pierre/diffs` · `@pierre/trees`

## License

MIT - see [`LICENSE`](LICENSE).

The bundled Commit Mono font is not covered by that: it is licensed separately
under the SIL Open Font License 1.1, see [`src/fonts/LICENSE`](src/fonts/LICENSE).
