import {
  displayActor,
  loadIdentity,
  loadRecord,
  loadRecords,
} from "./atproto/cached";
import { blobCid } from "./atproto/repo";
import type { Identity } from "./atproto/resolve";
import { avatarBlobUrl, buildDrawPlan, type Layer } from "./avatar";
import { BADGE_AWARD, type Badge, loadBadge } from "./badge";
import { getFolkLexicons, getFolkRepos } from "./folk";

export const PROFILE_COLLECTION = "lol.folk.profile";
const PROFILE_RKEY = "self";
const MAX_BADGES = 50;

export type PlayerPortrait = {
  layers: Layer[];
  /** Set only for a composited blob, the one shape Satori can put on a card. */
  blobUrl: string | null;
};

export type PlayerBadge = Badge & { awardUri: string };

export type PlayerSummary = {
  /** How the player is addressed in a URL: verified handle, else the DID. */
  actor: string;
  handle: string | null;
  name: string;
  portrait: PlayerPortrait;
};

export type Player = {
  did: string;
  handle: string | null;
  name: string;
  /** False when the identity resolves but holds no `lol.folk.profile`. */
  registered: boolean;
  portrait: PlayerPortrait | null;
  badges: PlayerBadge[];
};

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** A blob if the profile has one, else the trait stack - which defaults to a face. */
function buildPortrait(
  avatar: unknown,
  owner: { pds: string; did: string },
): PlayerPortrait {
  const cid = blobCid(avatar);
  if (cid) {
    const url = avatarBlobUrl(avatar, owner);
    if (url) {
      return {
        layers: [{ kind: "image", url, slot: "avatar", key: "blob" }],
        blobUrl: url,
      };
    }
  }

  // A blob's own keys (`ref`, `size`, `mimeType`) are not slot ids.
  const stored = cid ? {} : ((avatar ?? {}) as Record<string, unknown>);
  return { layers: buildDrawPlan(stored), blobUrl: null };
}

async function loadBadges(identity: Identity): Promise<PlayerBadge[]> {
  const { records } = await loadRecords(
    identity.pds,
    identity.did,
    BADGE_AWARD,
    MAX_BADGES,
  ).catch(() => ({ records: [] }));

  const badges = await Promise.all(
    records.map(async (record) => {
      const badge = await loadBadge(BADGE_AWARD, record.value, {
        pds: identity.pds,
        did: identity.did,
        uri: record.uri,
        display: displayActor(identity),
      });
      return badge && { ...badge, awardUri: record.uri };
    }),
  );

  // Only what FOLK signed: an award is a record in the player's own repo, so an
  // unattested one is a claim, not an achievement.
  return badges.filter(
    (badge): badge is PlayerBadge =>
      badge !== null && badge.provenance === "folk",
  );
}

/** Everyone on the network holding a FOLK profile, face and name only. */
export async function listPlayers(): Promise<PlayerSummary[]> {
  const { lexicons } = await getFolkLexicons().catch(() => ({ lexicons: [] }));
  const repos = await getFolkRepos(lexicons).catch(() => []);

  const players = await Promise.all(
    repos
      .filter((repo) => repo.collections.includes(PROFILE_COLLECTION))
      .map(async (repo) => {
        try {
          const identity = await loadIdentity(repo.did);
          const profile = await loadRecord(
            identity.pds,
            identity.did,
            PROFILE_COLLECTION,
            PROFILE_RKEY,
          );
          return {
            actor: repo.handleVerified && repo.handle ? repo.handle : repo.did,
            handle: identity.handle,
            name:
              str(profile.value.displayName) ?? identity.handle ?? identity.did,
            portrait: buildPortrait(profile.value.avatar, {
              pds: identity.pds,
              did: identity.did,
            }),
          };
        } catch {
          return null;
        }
      }),
  );

  return players.filter((player): player is PlayerSummary => player !== null);
}

/**
 * Throws only when the identity itself will not resolve. An actor with no FOLK
 * profile is a valid answer, just an empty one.
 */
export async function loadPlayer(actor: string): Promise<Player> {
  const identity = await loadIdentity(actor);

  const profile = await loadRecord(
    identity.pds,
    identity.did,
    PROFILE_COLLECTION,
    PROFILE_RKEY,
  ).catch(() => null);

  const badges = await loadBadges(identity);
  const portrait = profile
    ? buildPortrait(profile.value.avatar, {
        pds: identity.pds,
        did: identity.did,
      })
    : null;

  return {
    did: identity.did,
    handle: identity.handle,
    name: str(profile?.value.displayName) ?? identity.handle ?? identity.did,
    registered: profile !== null,
    portrait,
    badges,
  };
}
