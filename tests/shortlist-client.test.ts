import assert from "node:assert/strict";
import { test } from "node:test";
import { requestOutreach, scoreShortlist, searchShortlist, ShortlistApiError } from "../lib/shortlist-client.ts";

test("posts typed shortlist and outreach requests to the same-origin routes", async (t) => {
  const search = { storyline: "Find creators for a pistachio-kataifi chocolate launch." };
  const outreach = { ...search, creatorId: "tiktok:account", proofVideoId: "video" };
  const signal = new AbortController().signal;
  const ranked = { source: "fixture", notice: "fixture-no-match", plan: null, creators: [], scoring: "code-only", asOf: null };
  const draft = { draft: "Outreach draft", mode: "template", proof: { id: "video", url: "https://example.com/video" } };
  const fetchMock = t.mock.method(globalThis, "fetch", async (path: string) =>
    Response.json(path === "/api/campaign" ? draft : ranked));

  assert.deepEqual(await searchShortlist(search, signal), ranked);
  assert.deepEqual(await scoreShortlist(search), ranked);
  assert.deepEqual(await requestOutreach(outreach), draft);
  assert.deepEqual(fetchMock.mock.calls.map(({ arguments: [path, options] }) => ({
    path,
    method: options?.method,
    headers: options?.headers,
    body: options?.body,
    signal: options?.signal,
  })), [
    { path: "/api/search", method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(search), signal },
    { path: "/api/score", method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(search), signal: undefined },
    { path: "/api/campaign", method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(outreach), signal: undefined },
  ]);
});

test("retains API error messages and HTTP status and handles non-JSON errors", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ error: "Not available." }, { status: 400 }));
  await assert.rejects(searchShortlist({ storyline: "" }), { name: "ShortlistApiError", message: "Not available.", status: 400 });

  t.mock.restoreAll();
  t.mock.method(globalThis, "fetch", async () => new Response("Bad gateway", { status: 502 }));
  await assert.rejects(searchShortlist({ storyline: "" }), (error: unknown) =>
    error instanceof ShortlistApiError && error.status === 502);
});
