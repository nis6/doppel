import assert from "node:assert/strict";
import test from "node:test";
import fixture from "../fixtures/dubai-chocolate.json" with { type: "json" };
import { analyzeBrief } from "../lib/engine/brief-match.ts";
import { withNicheQueries } from "../lib/engine/plan.ts";
import { rankAccounts } from "../lib/engine/rank.ts";
import type { SearchFixture } from "../lib/oriane/types.ts";
import { buildSearch } from "../lib/oriane/query.ts";

const { search } = fixture as SearchFixture;
const sample = search.data.results[0];
const video = (id: string, caption: string) => ({ ...sample, id, profileHandle: id, caption, title: null, media: [], hashtags: [] });

test("requires complete concept phrases and puts supported mash-up matches first", () => {
  const storyline = "luxury dog perfume that smells like pizza";
  const brief = analyzeBrief(storyline);
  assert.deepEqual(brief.suggestions, ["dog perfume", "pizza"]);
  const result = rankAccounts([
    video("irrelevant", "I review dog food"),
    video("pizza", "Fresh pizza recipe"),
    video("full", "I tried a dog perfume that smells like pizza"),
  ], search.metadata.timestamp, storyline, brief);
  assert.deepEqual(result.map(({ handle, matchType, matchedConcepts }) => [handle, matchType, matchedConcepts]),
    [["full", "full", ["dog perfume", "pizza"]], ["pizza", "partial", ["pizza"]]]);
});

test("vague briefs suggest concrete angles; Dubai chocolate remains a complete food match", () => {
  const vague = analyzeBrief("asdf vibes only 🫠");
  assert.deepEqual(vague.concepts, []);
  assert.ok(vague.suggestions.length);
  const storyline = "Launch a pistachio-kataifi chocolate bar in Dubai with food creators";
  const result = rankAccounts([video("valid", "I made Dubai chocolate"), video("noise", "I love chocolate")],
    search.metadata.timestamp, storyline, analyzeBrief(storyline));
  assert.deepEqual(result.map(({ handle, matchType }) => [handle, matchType]), [["valid", "full"]]);
});

test("cleans a hand-soap brief and keeps category evidence without passing off unrelated clips", () => {
  const storyline = "Imy organic hand soap brand";
  const brief = analyzeBrief(storyline);
  assert.deepEqual(brief.concepts, ["organic hand soap"]);
  assert.deepEqual(brief.plan.spokenKeywords.slice(0, 2), ["organic hand soap", "hand soap"]);
  assert.ok(brief.plan.spokenKeywords.includes("handmade soap"));
  assert.ok(brief.suggestions.every((angle) => !angle.includes("imy")));
  const result = rankAccounts([
    video("unrelated", "I reviewed a soap opera"),
    video("category", "Trying this handmade soap"),
    { ...video("screen", "Restocking the sink"), media: [{ ...sample.media[0], transcript: null, onScreenText: ["Organic hand soap"] }] },
  ], search.metadata.timestamp, storyline, brief);
  assert.deepEqual(result.map(({ handle, matchType, matchedConcepts }) => [handle, matchType, matchedConcepts]),
    [["screen", "full", ["organic hand soap"]], ["category", "full", ["handmade soap"]]]);
});

test("one provider search includes product and adjacent niche queries", () => {
  const storyline = "My organic hand soap brand";
  const brief = analyzeBrief(storyline);
  const plan = withNicheQueries(brief.plan, brief.concepts[0]);
  assert.deepEqual(plan.spokenKeywords.slice(0, 5), brief.plan.spokenKeywords);
  assert.deepEqual(plan.spokenKeywords.slice(5), ["self care routine", "get ready with me", "everything shower"]);
  assert.deepEqual(plan.followerRange, brief.plan.followerRange);
  const { body } = buildSearch(plan, "asset");
  assert.equal(body.queries.length, 1);
  assert.equal(body.queries[0].operator, "or");
  assert.equal(body.queries[0].queries.length, 3);
});

test("a lifestyle creator can outrank a product mention on reach without admitting unrelated clips", () => {
  const storyline = "My organic hand soap brand";
  const ranked = rankAccounts([
    { ...video("small", "Testing organic hand soap"), viewsCount: 300, profileFollowersCount: 1000 },
    { ...video("lifestyle", "Weekend vlog"), hashtags: ["#GRWM"], viewsCount: 1_000_000, profileFollowersCount: 500_000 },
    { ...video("official", "Organic hand soap"), profileBio: "Official account", viewsCount: 1_000_000, profileFollowersCount: 500_000 },
    video("unrelated", "Football highlights"),
  ], search.metadata.timestamp, storyline, analyzeBrief(storyline));
  assert.deepEqual(ranked.map(({ handle, matchType }) => [handle, matchType]),
    [["lifestyle", "full"], ["small", "full"], ["official", "full"]]);
  assert.equal(ranked[0].appliedWeights.performance, 50);
  assert.equal(ranked[0].scoreBreakdown.productMention, 0);
  assert.match(ranked[0].categoryMatch!.reason, /grwm.*No direct product mention/);
  assert.equal(ranked[1].scoreBreakdown.productMention, 100);
  assert.match(ranked[1].categoryMatch!.reason, /mentions organic hand soap/);
  assert.match(ranked[2].categoryMatch!.reason, /ranked lower/);
});
