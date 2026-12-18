import { cache } from "react";
import {
  describeRepo,
  isFolkCollection,
  listRecords,
  listReposByCollection,
} from "./atproto/repo";
import { type Identity, resolveActor } from "./atproto/resolve";

export const LEXICON_AUTHORITY = "folk.lol";

/** The repo that publishes the lexicons, the badge definitions, and the key that signs awards. */
export const folkAuthority = cache(
  (): Promise<Identity> =>
    resolveActor({ type: "handle", handle: LEXICON_AUTHORITY }),
);

/** NSIDs in use before their lexicon was published. Remove each one as it ships. */
const UNPUBLISHED = ["lol.folk.profile"];

/**
 * Repos we can rewrite at will. Records here never freeze a lexicon, because we
 * can migrate or delete them before publishing a schema.
 */
const OWNED = new Set([
  "did:plc:ijmfftrkmxdxndel5hbxhzn3", // folk.lol
  "did:plc:vp2vpswj5saojaligk4qqq47", // gudulin.com
]);

export type Lexicon = { nsid: string; published: boolean };

export type FolkCollection = Lexicon & {
  /** Repos confirmed to hold records of this type. */
  holders: number;
  /**
   * False once a repo we do not control holds this type. Constraint comes from
   * records, not schemas: an unpublished lexicon is still bound by whatever is
   * already in the wild, it just binds retroactively at publish time.
   */
  breakable: boolean;
};

export type FolkRepo = {
  did: string;
  handle: string | null;
  handleVerified: boolean;
  collections: string[];
};

export async function getFolkLexicons(): Promise<{
  authorityDid: string;
  lexicons: Lexicon[];
}> {
  const authority = await folkAuthority();
  const { records } = await listRecords(
    authority.pds,
    authority.did,
    "com.atproto.lexicon.schema",
    { limit: 100 },
  );

  const published = records
    .map((record) => record.uri.split("/").pop() ?? "")
    .filter(isFolkCollection);

  const all = [...new Set([...published, ...UNPUBLISHED])].toSorted();
  return {
    authorityDid: authority.did,
    lexicons: all.map((nsid) => ({
      nsid,
      published: published.includes(nsid),
    })),
  };
}

export function summarize(
  lexicons: Lexicon[],
  repos: FolkRepo[],
): FolkCollection[] {
  return lexicons.map((lexicon) => {
    const holding = repos.filter((repo) =>
      repo.collections.includes(lexicon.nsid),
    );
    return {
      ...lexicon,
      holders: holding.length,
      breakable: holding.every((repo) => OWNED.has(repo.did)),
    };
  });
}

/**
 * Discovery via the relay, then confirmation against each repo - the relay
 * index still lists repos whose records have since been deleted.
 */
export async function getFolkRepos(lexicons: Lexicon[]): Promise<FolkRepo[]> {
  const candidates = await Promise.all(
    lexicons.map(({ nsid }) => listReposByCollection(nsid).catch(() => [])),
  );

  const dids = [...new Set(candidates.flat())];
  const repos = await Promise.all(
    dids.map(async (did) => {
      try {
        const identity = await resolveActor({ type: "did", did });
        const repo = await describeRepo(identity.pds, identity.did);
        return {
          did,
          handle: identity.handle,
          handleVerified: identity.handleVerified,
          collections: repo.collections.filter(isFolkCollection).toSorted(),
        };
      } catch {
        return null;
      }
    }),
  );

  return repos
    .filter(
      (repo): repo is FolkRepo => repo !== null && repo.collections.length > 0,
    )
    .toSorted((a, b) => b.collections.length - a.collections.length);
}
