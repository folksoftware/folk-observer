/**
 * NSIDs are dotted namespaces, so a repo's collection list is already a tree:
 *
 *   app.bsky.feed.post   ->  app/bsky/feed/post
 *   app.bsky.feed.like   ->  app/bsky/feed/like
 *   sh.tangled.publicKey ->  sh/tangled/publicKey
 *
 * @pierre/trees speaks path strings, so these two functions are the whole
 * adapter. NSID segments are alphanumeric with hyphens and can contain neither
 * "." nor "/", which makes the mapping a clean round trip in both directions.
 */

const SELF_LEAF = "(self)";

/**
 * The NSIDs that are also a namespace prefix of another NSID in the same list.
 */
function prefixCollections(collections: string[]): Set<string> {
  const prefixes = new Set<string>();
  for (const nsid of collections) {
    const segments = nsid.split(".");
    for (let i = 1; i < segments.length; i++) {
      prefixes.add(segments.slice(0, i).join("."));
    }
  }
  return new Set(collections.filter((nsid) => prefixes.has(nsid)));
}

function collectionsToTreePaths(collections: string[]): string[] {
  const alsoDirectories = prefixCollections(collections);
  return collections.map((nsid) => {
    const path = nsid.replaceAll(".", "/");
    return alsoDirectories.has(nsid) ? `${path}/${SELF_LEAF}` : path;
  });
}

export function treePathToCollection(path: string): string {
  const suffix = `/${SELF_LEAF}`;
  const nsidPath = path.endsWith(suffix) ? path.slice(0, -suffix.length) : path;
  return nsidPath.replaceAll("/", ".");
}

/**
 * Directory rows are the synthetic namespace groupings ("app/bsky/feed"), not
 * real collections, so callers must ignore them when routing. The tree reports
 * directories with a trailing slash.
 */
export function isTreeDirectoryPath(path: string): boolean {
  return path.endsWith("/");
}

type TrieNode = Map<string, TrieNode>;

/**
 * Rows the tree will show with every directory expanded. Leaves always take a
 * row; a directory takes a row too, except that a chain of single-child
 * directories collapses into one row (com/atproto/lexicon/ is one row, not
 * three) because the tree flattens them.
 *
 * This only seeds the server-rendered height. Once hydrated the component
 * reports its own visible count, so a change to the library's flattening rules
 * would cost one frame of layout shift rather than a wrong height.
 */
function countVisibleRows(paths: string[]): number {
  const root: TrieNode = new Map();
  for (const path of paths) {
    let node = root;
    for (const segment of path.split("/")) {
      let next = node.get(segment);
      if (!next) {
        next = new Map();
        node.set(segment, next);
      }
      node = next;
    }
  }

  const walk = (node: TrieNode): number => {
    let rows = 0;
    for (const child of node.values()) {
      if (child.size === 0) {
        rows += 1; // leaf
        continue;
      }
      // Descend through a single-child directory chain: it renders as one row.
      let tail = child;
      while (tail.size === 1) {
        const only = tail.values().next().value as TrieNode;
        if (only.size === 0) break; // single child is a leaf, so the chain ends
        tail = only;
      }
      rows += 1 + walk(tail);
    }
    return rows;
  };

  return walk(root);
}

/**
 * Built in one place because the server calls preloadFileTree() with these
 * options and the client calls useFileTree() with them: if the two disagree,
 * the preloaded markup does not match what hydration produces.
 */
export function collectionTreeOptions(collections: string[]) {
  const paths = collectionsToTreePaths(collections);
  return {
    id: "collections",
    paths,
    initialExpansion: "open" as const,
    initialVisibleRowCount: countVisibleRows(paths),
    // The search bar occupies height inside the host, which pushed rows out of
    // the sized viewport. Collections are few and fully expanded anyway, so
    // browser find-in-page covers what it offered.
    search: false,
  };
}
