import assert from "node:assert/strict";
import test from "node:test";
import fixture from "../fixtures/dubai-chocolate.json" with { type: "json" };
import { analyzeBrief, broadenEmptySearch } from "../lib/engine/brief-match.ts";
import { rankAccounts } from "../lib/engine/rank.ts";
import type { SearchFixture } from "../lib/oriane/types.ts";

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
  assert.ok(brief.broaderPlan?.spokenKeywords.includes("handmade soap"));
  assert.ok(brief.suggestions.every((angle) => !angle.includes("imy")));
  const result = rankAccounts([
    video("unrelated", "I reviewed a soap opera"),
    video("category", "Trying this handmade soap"),
    { ...video("screen", "Restocking the sink"), media: [{ ...sample.media[0], transcript: null, onScreenText: ["Organic hand soap"] }] },
  ], search.metadata.timestamp, storyline, brief);
  assert.deepEqual(result.map(({ handle, matchType, matchedConcepts }) => [handle, matchType, matchedConcepts]),
    [["screen", "full", ["organic hand soap"]], ["category", "partial", ["handmade soap"]]]);
});

test("only retries once with category text when initial results lack relevant proof", async () => {
  const storyline = "My organic hand soap brand";
  const brief = analyzeBrief(storyline);
  const plan = brief.plan;
  const initial = { ...search, data: { ...search.data, results: [video("noise", "I reviewed a soap opera")] } };
  const broad = { ...search, data: { ...search.data, results: [video("category", "I tried handmade soap")] } };
  let attempts = 0;
  const retrieveText = async (query: typeof plan) => {
    attempts++;
    assert.deepEqual(query.followerRange, plan.followerRange);
    assert.ok(query.spokenKeywords.includes("organic soap review"));
    return broad;
  };
  const result = await broadenEmptySearch(brief, plan, initial, retrieveText);
  assert.deepEqual(rankAccounts(result.search.data.results, search.metadata.timestamp, storyline, brief)
    .map(({ handle, matchType }) => [handle, matchType]), [["category", "partial"]]);
  assert.equal((await broadenEmptySearch(brief, plan, broad, retrieveText)).search, broad);
  assert.equal(attempts, 1);
});
