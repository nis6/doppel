import assert from "node:assert/strict";
import test from "node:test";
import { anchorPlan, briefSubject, fallbackPlan } from "../lib/engine/plan.ts";

test("fallback search keeps the product rather than launch language or tone", () => {
  const pickle = fallbackPlan("I am launching a quirky pickle brand");
  assert.deepEqual(pickle.spokenKeywords, ["pickle", "pickles", "pickle recipe", "pickle taste test", "pickle review"]);
  assert.deepEqual(pickle.hashtags, ["pickle", "pickles", "picklerecipe", "pickletastetest", "picklereview"]);

  const chocolate = fallbackPlan("We are launching a fun dark chocolate brand");
  assert.equal(chocolate.spokenKeywords[0], "dark chocolate");
  assert.ok(chocolate.hashtags.includes("darkchocolaterecipe"));
});

test("retains product keywords and rejects unanchored model queries", () => {
  const storyline = "Launch a pistachio-kataifi chocolate bar in Dubai with food creators";
  const base = fallbackPlan(storyline);
  const plan = anchorPlan({ ...base, spokenKeywords: ["fun jar", "craveable bite", "Dubai chocolate review"],
    hashtags: ["funjar", "pistachioreview"], visualDescription: "An ad for a fun jar" }, base, briefSubject(storyline));
  assert.deepEqual(plan.spokenKeywords.slice(0, 3), ["pistachio kataifi", "dubai chocolate", "Dubai chocolate review"]);
  assert.ok(!plan.hashtags.includes("funjar"));
  assert.equal(plan.visualDescription, base.visualDescription);
});
