"use client";

import { File } from "@pierre/diffs/react";
import type { PreloadedFileResult } from "@pierre/diffs/ssr";
import { registerFolkYurei } from "@/lib/diffs-theme";

// Registers in the browser runtime too, so hydration resolves the same theme
// the server used to produce prerenderedHTML.
registerFolkYurei();

/**
 * The @pierre/diffs React entry ships no "use client" directive of its own, so
 * this wrapper owns the client boundary. Props come from preloadFile() on the
 * server, which means the highlighted markup is in the HTML on first paint and
 * hydration only re-attaches interaction.
 */
export function RecordJson(props: PreloadedFileResult<undefined, undefined>) {
  return <File {...props} />;
}
