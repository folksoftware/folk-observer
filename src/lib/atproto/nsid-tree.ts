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

/**
 * Rows the tree shows fully collapsed: one per top-level segment. NSIDs have at
 * least three segments, so every top-level row is a directory, and a chain of
 * single-child directories (blog/pckt/) flattens into that one row.
 *
 * This only seeds the server-rendered height. Once hydrated the component
 * reports its own visible count.
 */
const collapsedRowCount = (paths: string[]) =>
  new Set(paths.map((path) => path.split("/")[0])).size;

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
    // The long tail is mostly other apps' namespaces: show the top level only.
    initialExpansion: "closed" as const,
    initialVisibleRowCount: collapsedRowCount(paths),
    // The search bar occupies height inside the host, which pushed rows out of
    // the sized viewport.
    search: false,
  };
}
