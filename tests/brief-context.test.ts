import assert from "node:assert/strict";
import test from "node:test";
import { briefNudge, refineNudge } from "../lib/engine/brief-context.ts";

test("the fallback reacts to the product and asks only about missing details", () => {
  const pickle = briefNudge("I am launching a quirky pickle brand");
  assert.match(pickle.reaction, /pickle/i);
  assert.deepEqual(pickle.questions.map(({ field }) => field), ["audience", "platform"]);
  assert.ok(pickle.questions[0].options.includes("BBQ dads"));

  const gloss = briefNudge("spicy mango hot sauce lip gloss");
  assert.match(gloss.reaction, /spicy mango hot sauce lip gloss/i);
  assert.ok(gloss.questions.find(({ field }) => field === "vibe")?.options.includes("Gloss swatches"));
  assert.ok(briefNudge("luxury dog perfume").questions[0].options.includes("Pup spa regulars"));
});

test("keeps good model copy, replaces unsupported platforms, and falls back for stock phrasing", () => {
  const fallback = briefNudge("I am launching a quirky pickle brand");
  const result = {
    reaction: "Quirky pickles? I’m listening.",
    questions: [
      { ...fallback.questions[0], options: ["BBQ dads", "Brine drinkers"] },
      { ...fallback.questions[1], question: "Facebook first?", options: ["Facebook", "TikTok"] },
    ],
  };
  const refined = refineNudge(result, fallback);
  assert.equal(refined.reaction, result.reaction);
  assert.deepEqual(refined.questions[0], result.questions[0]);
  assert.deepEqual(refined.questions[1].options, ["TikTok", "Instagram", "YouTube"]);
  assert.doesNotMatch(refined.questions[1].question, /facebook/i);
  for (const stock of ["Foodies", "Snack enthusiasts", "Health‑conscious consumers", "High-end dog lovers"]) {
    assert.equal(refineNudge({ ...result, questions: [{ ...result.questions[0], options: [stock] }] }, fallback), fallback);
  }
});

test("a rich brief skips questions, one missing detail is asked, and visual cues can answer vibe", () => {
  const brief = "Launching a pistachio chocolate bar for adventurous snack fans with playful tasting videos";
  assert.deepEqual(briefNudge(brief).questions.map(({ field }) => field), ["platform"]);
  assert.deepEqual(briefNudge(brief + " on TikTok").questions, []);
  const gloss = briefNudge("mango lip gloss", ["retro packaging", "orange tube"]);
  assert.deepEqual(gloss.questions.map(({ field }) => field), ["audience", "platform"]);
  assert.equal(briefNudge("asdf vibes only").questions[0].field, "product");
});
