import type { Override } from "./namespaces";

// Manual corrections to the namespace each listing owns, keyed by listing AT URI.
export const overrides: Record<string, Override> = {
  // FOLK: at-store has not detected its OAuth client metadata yet, so its scope is empty.
  "at://did:plc:ijmfftrkmxdxndel5hbxhzn3/fyi.atstore.listing.detail/3mwtgfucyz2du": {
    add: ["lol.folk"],
  },
  // Tangled: moved from tangled.sh (`sh.tangled`) to tangled.org (`org.tangled`) in late Oct 2026.
  // Both handles resolve to did:plc:wshs7t2adsemcrrd4snkeqli.
  "at://did:plc:dvy6bdnofdfc4php4s5b457d/fyi.atstore.listing.detail/3mj66idq2fp2t": {
    add: ["sh.tangled"],
  },
  // Pinkleap: site and handle are pinkleap.app, records are under `social.pinkleap`, whose
  // `_lexicon` DNS record names the listing's account.
  "at://did:plc:bokpqlfmibo7e6borxfbfice/fyi.atstore.listing.detail/3mkn5lvaydcpy": {
    add: ["app.pinkleap", "social.pinkleap"],
  },
};
