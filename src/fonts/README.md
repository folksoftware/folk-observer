# Fonts

## Commit Mono

Version 1.143, from the official release:
<https://github.com/eigilnikolajsen/commit-mono/releases/tag/v1.143>
(asset `CommitMono-1.143.zip`, stock build - no custom alternates or features).

Licensed under the SIL Open Font License 1.1 - see `LICENSE`, copied from
[`LICENSE-FONT`](https://github.com/eigilnikolajsen/commit-mono/blob/master/LICENSE-FONT)
in the upstream repo.

The release ships OTF; these are converted to WOFF2 (`fontTools`, `flavor =
"woff2"`) which is the same outlines at ~47KB instead of ~270KB. `next/font/local`
preloads every declared face, so the uncompressed originals would have put half a
megabyte in front of first paint.

To update, download the newer release, then:

```sh
python3 -c '
from fontTools.ttLib import TTFont
for w in ("400", "700"):
    f = TTFont(f"CommitMono-{w}-Regular.otf")
    f.flavor = "woff2"
    f.save(f"CommitMono-{w}-Regular.woff2")
'
```

Only 400 and 700 upright are vendored. Italics exist upstream but nothing here
asks for them, and each added face is another preloaded request.

## Geist and Geist Pixel

For OG images only (`src/lib/og.tsx`): Satori reads TTF, OTF and WOFF, not
WOFF2, and drops its default font once any font is passed. The pages load
Geist Pixel through `next/font/google`.

- `Geist-Regular.ttf` - the file `next/og` bundles as its default, copied from
  `node_modules/next/dist/compiled/@vercel/og/`.
- `GeistPixel-Uppercase.ttf` - Google Fonts' static instance, subset to the
  wordmark's glyphs (A-Z and space):

```sh
curl -s "https://fonts.googleapis.com/css2?family=Geist+Pixel&text=ABCDEFGHIJKLMNOPQRSTUVWXYZ%20"
# then download the .ttf URL it returns
```

Both are licensed under the SIL Open Font License 1.1 - see `LICENSE-Geist`.
