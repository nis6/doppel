import assert from "node:assert/strict";
import fixture from "../fixtures/dubai-chocolate-groq.json" with { type: "json" };

const baseUrl = process.env.TEST_BASE_URL ?? "http://127.0.0.1:3000";
async function post(path, body, status = 200) {
  const response = await fetch(new URL(`/api/${path}`, baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
}

const input = { storyline: fixture.storyline };
const search = await post("search", input);
assert.equal(search.source, "fixture");
assert.equal(search.scoring, "hybrid");
assert.deepEqual(search.plan, fixture.plan);
assert.equal(search.creators.length, 35);
const savedFits = new Map(fixture.groq.style.response.fits.map((fit) => [fit.handle, fit]));
assert.equal(search.creators.filter((creator) => creator.scoreMode === "hybrid").length, savedFits.size);
for (const creator of search.creators) {
  const fit = savedFits.get(creator.id);
  assert.equal(creator.scoreMode, fit ? "hybrid" : "code-only");
  assert.equal(creator.appliedWeights.styleFit, fit ? 30 : 0);
  assert.equal(creator.styleReason, fit?.reason ?? null);
  assert.equal(creator.scoreBreakdown.styleFit, fit ? Math.round(fit.fit_0_to_10 * 1000) / 100 : null);
}
console.log("POST /api/search: 200; 35 real ranked accounts, replayed Groq plan and 10 style fits.");

assert.deepEqual(await post("score", input), search);
console.log("POST /api/score: 200; identical deterministic ranking.");

const saved = fixture.groq.outreach;
const creator = search.creators.find(({ id }) => id === saved.creatorId);
const video = creator.proofVideos.find(({ id }) => id === saved.proofVideoId);
const outreach = await post("campaign", { ...input, kind: "outreach", creatorId: creator.id, proofVideoId: video.id });
assert.equal(outreach.mode, "fixture");
assert.deepEqual(outreach.proof, { id: video.id, url: video.url });
assert.equal(outreach.draft, `${saved.response.trim()}\n\nThe video that caught our eye: ${video.url}`);
const other = search.creators.find(({ id }) => id !== saved.creatorId);
const uncaptured = await post("campaign", { ...input, creatorId: other.id });
assert.equal(uncaptured.mode, "template");
assert.ok(uncaptured.draft.includes(other.proofVideos[0].url));
console.log("POST /api/campaign: 200; saved outreach replayed; uncaptured creator received a template.");

const empty = await post("search", { storyline: "A new storyline without a matching fixture." });
assert.equal(empty.notice, "fixture-no-match");
assert.deepEqual(empty.creators, []);
await post("search", { storyline: "" }, 400);
await post("search", { ...input, productImageUrl: "https://127.0.0.1/a.webp" }, 400);
await post("campaign", { ...input, creatorId: creator.id, proofVideoId: "unrelated" }, 404);
console.log("Fixture miss, invalid search, unsafe image URL and unrelated proof: verified.");

const pickle = await post("search", { storyline: "Looking for creators for a new snack", answers: ["product: dill pickles"] });
assert.equal(pickle.fixtureLabel, "Quirky pickle brand");
assert.equal(pickle.creators.length, 35);
const filteredPickle = await post("search", { storyline: "New deli pickles", regions: ["US"] });
assert.equal(filteredPickle.notice, null);
assert.equal(filteredPickle.creators.length, 35);
assert.ok(filteredPickle.creators.every(({ regionEvidence }) => regionEvidence.kind === "unknown"));
const picklePack = await post("campaign-pack", { storyline: "New deli pickles" });
assert.equal(picklePack.source, "template");
console.log("Saved replay matched a follow-up answer; untagged pickle clips retained; pickle pack used its template.");
