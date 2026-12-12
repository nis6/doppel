import assert from "node:assert/strict";
import test from "node:test";
import fixture from "../fixtures/dubai-chocolate.json" with { type: "json" };
import { analyzeBrief } from "../lib/engine/brief-match.ts";
import { codeNichePlan, mergeNichePlans, normalizeProductWords, withNicheQueries } from "../lib/engine/plan.ts";
import { incorporateAudienceFits, rankAccounts, rankAudienceAccounts } from "../lib/engine/rank.ts";
import { addRegionEvidence, prioritizeRegions, videosInRegions } from "../lib/engine/regions.ts";
import type { SearchFixture } from "../lib/oriane/types.ts";
import { buildNicheSearch, buildSearch } from "../lib/oriane/query.ts";

const { search } = fixture as SearchFixture;
const sample = search.data.results[0];
const video = (id: string, caption: string) => ({ ...sample, id, profileHandle: id, caption, title: null, media: [], hashtags: [] });

test("Dubai example retains the established product name and hashtag", () => {
  const brief = analyzeBrief(fixture.storyline);
  const plan = codeNichePlan(brief.plan, brief.productHead, fixture.storyline);
  const { filters } = buildNicheSearch(plan, brief.plan.followerRange).body.queries[0].queries[0];
  assert.ok(filters.caption!.includesExactly.values.includes("Dubai chocolate"));
  assert.ok(filters.hashtags!.exactMatch.values.includes("dubaichocolate"));
});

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

test("niche search joins named clauses and a niche account can outrank a literal product match", () => {
  const brief = analyzeBrief("protein bar for gym girls");
  const plan = codeNichePlan(brief.plan, brief.concepts[0], "protein bar for gym girls");
  assert.ok(plan.nicheTerms.includes("workout routine"));
  assert.ok(plan.productTerms.includes("protein bar"));
  const request = buildNicheSearch(plan, brief.plan.followerRange);
  assert.match(request.path, /projection=default&limit=50/);
  assert.deepEqual(request.body.queries[0].queries.map(({ name }) => name), ["product", "niche_spoken", "niche_caption"]);
  const accounts = rankAudienceAccounts([
    { ...video("niche", "Morning workouts"), matchedQueries: ["niche_caption", "niche_spoken"], profileFollowersCount: 5000, viewsCount: 5000 },
    { ...video("product", "Trying a protein bar"), matchedQueries: ["product"], profileFollowersCount: 1000, viewsCount: 50 },
  ], search.metadata.timestamp);
  assert.deepEqual(accounts.map((account) => account.matchType), ["niche", "product"]);
  assert.equal(accounts[0].audienceScore?.breakdown.relevance, 70);
  assert.equal(accounts[1].audienceScore?.breakdown.relevance, 100);
  assert.equal(accounts[0].audienceScore?.weights.audienceFit, 0);
  const ranked = incorporateAudienceFits(accounts, [{ handle: accounts[0].id, nicheFit_0_to_10: 9, reason: "Workout routines fit the brief." }]);
  assert.equal(ranked[0].audienceScore?.breakdown.audienceFit, 90);
  assert.equal(ranked[0].audienceScore?.weights.audienceFit, 35);
  assert.equal(ranked[0].scoreMode, "hybrid");
});

test("a scent or flavor modifier alone cannot match the product search", () => {
  for (const [storyline, head, modifier] of [
    ["luxury dog perfume that smells like pizza", "dog perfume", "pizza"],
    ["pizza-scented dog perfume", "dog perfume", "pizza"],
    ["spicy mango hot sauce lip gloss", "lip gloss", "spicy mango hot sauce"],
  ]) {
    const brief = analyzeBrief(storyline);
    const plan = codeNichePlan(brief.plan, brief.productHead, storyline);
    const product = buildNicheSearch(plan, brief.plan.followerRange).body.queries[0].queries[0];
    const terms = product.filters.caption!.includesExactly.values;
    assert.ok(!terms.includes(modifier), `${storyline}: product query contains standalone modifier ${modifier}`);
    assert.ok(terms.includes(head), `${storyline}: product query is missing ${head}`);
  }
});

test("niche caption search matches plain phrases as well as hashtag spellings", () => {
  const storyline = "organic hand soap brand";
  const brief = analyzeBrief(storyline);
  const plan = codeNichePlan(brief.plan, brief.productHead, storyline);
  const clause = buildNicheSearch(plan, brief.plan.followerRange).body.queries[0].queries.find(({ name }) => name === "niche_caption")!;
  assert.ok(clause.filters.caption!.includesExactly.values.includes("get ready with me"));
  assert.ok(clause.filters.caption!.includesExactly.values.includes("getreadywithme"));
  assert.ok(clause.filters.hashtags!.exactMatch.values.includes("getreadywithme"));
});

test("code planner uses the product head after multi-word scent and flavor modifiers", () => {
  for (const storyline of ["vanilla bean-scented dog perfume", "salted caramel-flavoured protein bar"]) {
    const brief = analyzeBrief(storyline);
    const plan = codeNichePlan(brief.plan, brief.productHead, storyline);
    assert.equal(plan.productTerms[0], storyline.split(/(?:scented|flavoured) /)[1]);
  }
});

test("combines refined and fallback product terms without admitting standalone modifiers", () => {
  const storyline = "candle x hand soap";
  const brief = analyzeBrief(storyline);
  const plan = codeNichePlan(brief.plan, brief.productHead, storyline, brief.additionalProductHeads);
  assert.ok(plan.productTerms.includes("hand soap"));
  const merged = mergeNichePlans(plan, { ...plan, productTerms: ["candle", "hand soap", "hand wash"] }, brief.productHead, brief.productModifiers);
  assert.ok(merged.productTerms.includes("hand soap") && merged.productTerms.includes("hand wash"));

  const scent = analyzeBrief("dog perfume that smells like pizza");
  const fallback = codeNichePlan(scent.plan, scent.productHead, "dog perfume that smells like pizza");
  const refined = { ...fallback, productTerms: ["dog perfume", "pizza", "pizza reviews", "pet fragrance"] };
  assert.deepEqual(mergeNichePlans(fallback, refined, scent.productHead, scent.productModifiers).productTerms,
    ["dog perfume", "dog perfume review", "pet fragrance"]);
});

test("normalizes common joined products and retrieves self-care niches for hand soap", () => {
  assert.equal(normalizeProductWords("handsoap bodywash facewash lipgloss haircare skincare"),
    "hand soap body wash face wash lip gloss hair care skin care");
  const storyline = normalizeProductWords("launching my handsoap brand");
  const brief = analyzeBrief(storyline);
  const plan = codeNichePlan(brief.plan, brief.productHead, storyline);
  assert.equal(plan.productTerms[0], "hand soap");
  assert.ok(plan.nicheTerms.includes("self care") && plan.nicheTerms.includes("home reset"));
});

test("adds an independent regional clause without weakening product and niche matching", () => {
  const brief = analyzeBrief("hand soap");
  const plan = codeNichePlan(brief.plan, brief.productHead, "hand soap");
  const { body } = buildNicheSearch(plan, brief.plan.followerRange, ["AE", "JP"]);
  assert.equal(body.operator, "and");
  assert.deepEqual(body.queries[0], buildNicheSearch(plan, brief.plan.followerRange).body.queries[0]);
  const geography = body.queries[1];
  assert.equal(geography.operator, "or");
  assert.deepEqual(geography.filters?.locationCountryCode.includes, ["AE", "JP"]);
  assert.ok(["Dubai", "Abu Dhabi", "UAE", "Japan"].every((term) => geography.filters?.caption.includesExactly.values.includes(term)));
  assert.ok(["dubai", "uae", "dubaiinfluencer", "mydubai"].every((tag) => geography.filters?.hashtags.exactMatch.values.includes(tag)));
});

test("ranks UAE proof and mentions ahead of unknowns while dropping explicitly foreign clips", () => {
  const clips = [
    { ...video("foreign", "Dubai"), locationCountryCode: "US" },
    { ...video("unknown", "Self-care"), locationCountryCode: null },
    { ...video("caption", "A routine in Dubai"), locationCountryCode: null },
    { ...video("bio", "Self-care"), profileBio: "Abu Dhabi", locationCountryCode: null },
    { ...video("tag", "Self-care"), hashtags: ["#mydubai"], locationCountryCode: null },
    { ...video("posted", "Self-care"), locationCountryCode: "AE" },
  ].map((clip) => ({ ...clip, matchedQueries: ["niche_caption"] }));
  const allowed = videosInRegions(clips, ["AE"]);
  const ranked = addRegionEvidence(rankAudienceAccounts(allowed, search.metadata.timestamp), allowed, ["AE"]);
  assert.deepEqual(Object.fromEntries(ranked.map(({ handle, regionEvidence }) => [handle, regionEvidence?.label])), {
    posted: "Posted in UAE", bio: "Mentions Abu Dhabi", caption: "Mentions Dubai", tag: "Mentions Dubai", unknown: "Location unknown",
  });
  const unknown = ranked.at(-1)!;
  const hybrid = incorporateAudienceFits(ranked, [{ handle: unknown.id, nicheFit_0_to_10: 10, reason: "Relevant routines." }]);
  assert.deepEqual(prioritizeRegions(hybrid).map(({ regionEvidence }) => regionEvidence?.kind),
    ["posted", "mention", "mention", "mention", "unknown"]);
});
