import assert from "node:assert/strict";
import { test } from "node:test";
import fixture from "../fixtures/dubai-chocolate.json" with { type: "json" };
import { applyWeights, incorporateAudienceFits, incorporateStyle, rankAccounts, rankAudienceAccounts, shortlistStyleEvidence } from "../lib/engine/rank.ts";
import { buildSearch } from "../lib/oriane/query.ts";
import type { SearchFixture } from "../lib/oriane/types.ts";

const { plan, search } = fixture as SearchFixture;

test("audience scores keep UAE clip and bio evidence ahead of higher-scoring unknowns", () => {
  const clips = [
    { id: "clip", profileBio: null, locationCountryCode: "AE" },
    { id: "bio", profileBio: "Dubai creator", locationCountryCode: null },
    { id: "unknown", profileBio: null, locationCountryCode: null },
  ].map((clip) => ({ ...search.data.results[0], ...clip, profileHandle: clip.id, matchedQueries: ["product"] }));
  const candidates = rankAudienceAccounts(clips, search.metadata.timestamp);
  const fits = candidates.map(({ id, handle }) => ({
    handle: id, nicheFit_0_to_10: handle === "unknown" ? 10 : handle === "bio" ? 5 : 1, reason: "Relevant routines.",
  }));
  assert.deepEqual(incorporateAudienceFits(candidates, fits).map(({ handle }) => handle), ["unknown", "bio", "clip"]);
  assert.deepEqual(incorporateAudienceFits(candidates, fits, ["AE"], clips).map(({ handle }) => handle), ["bio", "clip", "unknown"]);
});

test("unassessed candidates do not leapfrog the assessed shortlist on fallback scores", () => {
  const candidates = rankAudienceAccounts(Array.from({ length: 16 }, (_, index) => ({
    ...search.data.results[0], id: String(index), profileHandle: `creator${index}`, matchedQueries: ["product"],
  })), search.metadata.timestamp);
  const assessed = candidates.slice(0, 15);
  const ranked = incorporateAudienceFits(candidates, assessed.map(({ id }) =>
    ({ handle: id, nicheFit_0_to_10: 1, reason: "Weak audience fit." })));
  assert.equal(ranked[15].id, candidates[15].id);
  assert.ok(ranked.slice(0, 15).every(({ scoreMode }) => scoreMode === "hybrid"));
  assert.equal(ranked[15].audienceScore?.breakdown.audienceFit, null);
});

test("ranks real account evidence with complete, renormalized code-only scores", () => {
  const ranked = rankAccounts(search.data.results, search.metadata.timestamp);
  assert.equal(ranked.length, 27);
  assert.deepEqual(ranked, rankAccounts(search.data.results, search.metadata.timestamp));
  assert.ok(ranked.every((account, index) => !index || ranked[index - 1].score >= account.score));

  for (const account of ranked) {
    assert.equal(account.scoreMode, "code-only");
    assert.equal(account.scoreBreakdown.styleFit, null);
    assert.equal(account.appliedWeights.styleFit, 0);
    assert.ok(Math.abs(Object.values(account.appliedWeights).reduce((sum, weight) => sum + weight, 0) - 100) < 1e-9);
    assert.ok(account.proofVideos.length >= 1 && account.proofVideos.length === account.matchingVideoCount);
    for (const proof of account.proofVideos) {
      const original = search.data.results.find((row) => row.id === proof.id)!;
      assert.equal(proof.viewsCount, original.viewsCount);
      assert.equal(proof.publishedAt, original.publishedAt);
      assert.equal(proof.thumbnailMediaUrl, original.thumbnailMediaUrl);
    }
  }
});

test("blends valid style scores only for the matching namespaced accounts", () => {
  const base = rankAccounts(search.data.results, search.metadata.timestamp);
  const top = shortlistStyleEvidence(base);
  assert.equal(top.length, 10);
  assert.ok(top.every((account) => account.captions.every((caption) => caption.length <= 120)
    && (account.transcript?.length ?? 0) <= 200));
  const [{ id }] = top;
  const ranked = incorporateStyle(base, [{ handle: id, fit_0_to_10: 8, reason: "Uses a clear taste-test format." }]);
  const account = ranked.find((candidate) => candidate.id === id)!;
  assert.equal(account.scoreMode, "hybrid");
  assert.equal(account.scoreBreakdown.styleFit, 80);
  assert.equal(account.appliedWeights.styleFit, 30);
  assert.equal(account.score, applyWeights(account.scoreBreakdown).score);
  assert.deepEqual(ranked.find((candidate) => candidate.id === base[1].id), base[1]);
});

test("uses a common follower filter and three named OR search clauses", () => {
  const search = buildSearch(plan, "ast_visual_reference");
  assert.match(search.path, /projection=default/);
  assert.equal(search.body.operator, "and");
  assert.deepEqual(search.body.filters.profileFollowersCount, plan.followerRange);
  assert.ok(!("viewsCount" in search.body.filters));
  const [group] = search.body.queries;
  assert.equal(group.operator, "or");
  assert.deepEqual(group.queries.map(({ name }) => name), ["transcript", "caption", "visual"]);
});

test("live rank favors topical creator clips over official ads and incidental speech", () => {
  const video = search.data.results[0];
  const brand = { ...video, id: "brand", profileHandle: "foodco_official", profileDisplayName: "FoodCo",
    profileBio: "Official account", caption: "Introducing our new dark chocolate. Shop now! #ad",
    hashtags: [], media: [] };
  const irrelevant = { ...video, id: "unrelated", profileHandle: "concert", profileDisplayName: "Concert Fan",
    profileBio: null, caption: "Tickets for the concert", hashtags: [],
    media: [{ ...video.media[0], transcript: "Chocolate and concert tickets." }] };
  const creator = { ...video, id: "creator", profileHandle: "dessertfan", profileDisplayName: "Dessert Fan",
    profileBio: null, caption: "I tried a dark chocolate recipe #sponsored", hashtags: [], media: [] };
  const ranked = rankAccounts([brand, irrelevant, creator], search.metadata.timestamp, "We are launching a dark chocolate brand");
  assert.equal(ranked[0].handle, "dessertfan");
  assert.ok(ranked[0].scoreBreakdown.retrievalRelevance > ranked[1].scoreBreakdown.retrievalRelevance);
});
