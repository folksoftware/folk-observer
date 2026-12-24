import assert from "node:assert/strict";
import { test } from "node:test";
import type { Listing } from "./atstore";
import { domainCandidates } from "./domain-namespaces";

const listing = (name: string, url: string | null, handle: string | null = null): Listing => ({
  uri: name,
  name,
  type: "app",
  url,
  handle,
  did: null,
  icon: null,
  hero: null,
  tagline: null,
  category: null,
  tags: [],
  rating: null,
  reviews: 0,
  links: [],
  listedAt: null,
  scope: "atproto transition:generic",
});

const candidates = (listings: Listing[], owned: [string, string[]][] = []) =>
  Object.fromEntries(domainCandidates(listings, new Map(owned)));

test("a listing without a usable scope gets its own domain", () => {
  assert.deepEqual(candidates([listing("flashes", "https://www.flashes.blue/", "flashes.blue")]), {
    flashes: ["blue.flashes"],
  });
});

test("the site host comes before the handle, and a subdomain's parent is not claimed", () => {
  assert.deepEqual(candidates([listing("skywrite", "https://skywrite.polhem.us", "polhem.blue")]), {
    skywrite: ["us.polhem.skywrite", "blue.polhem"],
  });
});

test("the listing at the domain's root beats listings on its subdomains and paths", () => {
  assert.deepEqual(
    candidates([
      listing("popfeed", "https://popfeed.social/"),
      listing("paperbnd", "https://paperbnd.popfeed.social/"),
      listing("cannon", "https://popfeed.social/cannon"),
    ]),
    { popfeed: ["social.popfeed"], paperbnd: ["social.popfeed.paperbnd"] },
  );
});

test("a domain several listings claim equally goes to none", () => {
  assert.deepEqual(
    candidates([
      listing("one", "https://one.waow.tech", "waow.tech"),
      listing("two", "https://two.waow.tech", "waow.tech"),
    ]),
    { one: ["tech.waow.one"], two: ["tech.waow.two"] },
  );
});

test("shared hosts, platform domains and pages on other sites claim nothing", () => {
  assert.deepEqual(
    candidates([
      listing("hosted", "https://hosted.vercel.app", "someone.bsky.social"),
      listing("bluesky", "https://bsky.app"),
      listing("page", "https://github.com/owner/repo"),
    ]),
    { hosted: ["app.vercel.hosted"] },
  );
});

test("listings with namespaces keep them, and nobody else gets an overlapping one", () => {
  assert.deepEqual(
    candidates(
      [listing("owner", "https://owner.dev"), listing("other", "https://other.dev", "shared.app")],
      [["owner", ["app.shared.feed"]]],
    ),
    { other: ["dev.other"] },
  );
});
