"use client";

import { FILE_TREE_DEFAULT_ITEM_HEIGHT } from "@pierre/trees";
import type { FileTreePreloadedData } from "@pierre/trees/react";
import { FileTree, useFileTree, useFileTreeSelector } from "@pierre/trees/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  collectionTreeOptions,
  isTreeDirectoryPath,
  treePathToCollection,
} from "@/lib/atproto/nsid-tree";
import { collectionHref } from "@/lib/links";

/**
 * @pierre/trees renders rows as its own elements rather than anchors, so
 * navigation goes through onSelectionChange + router. That is also why this is
 * used only for the long tail of non-FOLK collections: the FOLK list stays as
 * real <Link> anchors, which is what sitemap.ts and the crawler depend on.
 */
export function CollectionTree({
  actor,
  collections,
  preloadedData,
}: {
  actor: string;
  collections: string[];
  preloadedData: FileTreePreloadedData;
}) {
  const router = useRouter();

  const options = useMemo(() => collectionTreeOptions(collections), [collections]);

  const onSelectionChange = useCallback(
    (selected: readonly string[]) => {
      const path = selected[0];

      // Namespace groupings are synthetic and have no page of their own.
      if (!path || isTreeDirectoryPath(path)) {
        return;
      }

      router.push(collectionHref(actor, treePathToCollection(path)));
    },
    [actor, router],
  );

  const { model } = useFileTree({ ...options, onSelectionChange });

  // The tree virtualizes against an explicit host height, so a fixed height
  // would clip rows behind an inner scrollbar. Tracking the model's own visible
  // count keeps the host exactly as tall as its contents, and keeps it correct
  // when expanding, collapsing, or searching changes how many rows there are.
  //
  // The selector reports 1 until the model has been built, which on the server
  // is every render, so the server-computed estimate drives the height until
  // mount. Both numbers agree for the initial collapsed tree, so adopting the
  // live count does not shift the layout.
  const visibleRows = useFileTreeSelector(model, (m) => m.getVisibleCount());
  const [mounted, setMounted] = useState(false);

  // oxlint-disable-next-line react/set-state-in-effect -- flips once, after hydration
  useEffect(() => setMounted(true), []);
  const rows = mounted ? visibleRows : options.initialVisibleRowCount;

  return (
    <FileTree
      model={model}
      preloadedData={preloadedData}
      style={
        {
          height: rows * FILE_TREE_DEFAULT_ITEM_HEIGHT,
          // Content-box, so the padding adds to the rows' height rather than
          // eating into it; the host paints the background behind both.
          boxSizing: "content-box",
          paddingBlock: "0.5rem",
          // Match the site palette instead of pulling in a resolved Shiki theme.
          "--trees-bg-override": "var(--raised)",
          "--trees-fg-override": "var(--text-dim)",
          "--trees-fg-muted-override": "var(--text-faint)",
          "--trees-accent-override": "var(--grass)",
          "--trees-border-color-override": "var(--border)",
          "--trees-font-family-override": "var(--font-mono)",
        } as React.CSSProperties
      }
    />
  );
}
