import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";

// The module opens the database client, which connects only on a query.
process.env.SUPABASE_CONNECTION_STRING ??= "postgres://localhost/none";

const { hostOf } = await import("./hosts");

const DID = "did:plc:ewvi7nxzyoun6zhxrhs64oiz";

function answer(t: TestContext, respond: () => Promise<Response>) {
  t.mock.method(globalThis, "fetch", respond);
  // Retries without the wait.
  t.mock.method(globalThis, "setTimeout", (run: () => void) => run());
}

test("names the server in the DID document", async (t) => {
  const service = {
    id: "#atproto_pds",
    type: "AtprotoPersonalDataServer",
    serviceEndpoint: "https://pds.example.com",
  };

  answer(t, async () => Response.json({ id: DID, service: [service] }));
  assert.equal(await hostOf(DID), "pds.example.com");
});

test("a missing document, no server in it or an unsupported DID is final", async (t) => {
  answer(t, async () => new Response(null, { status: 404 }));
  assert.equal(await hostOf(DID), null);
  assert.equal(await hostOf("did:key:abc"), null);

  answer(t, async () => Response.json({ id: DID }));
  assert.equal(await hostOf(DID), null);
});

test("an outage leaves the server to look up again", async (t) => {
  answer(t, async () => new Response(null, { status: 503 }));
  assert.equal(await hostOf(DID), undefined);

  answer(t, () => Promise.reject(new TypeError("fetch failed")));
  assert.equal(await hostOf(DID), undefined);
});
