import assert from "node:assert/strict";
import test from "node:test";
import { parseAudienceFits } from "../lib/llm/audience-fit.ts";

const accounts = new Map([
  ["instagram:same", "instagram:same"],
  ["tiktok:same", "tiktok:same"],
]);
const fit = (handle: string, reason = "The routines fit the brief.", nicheFit_0_to_10 = 8) =>
  ({ handle, reason, nicheFit_0_to_10 });

test("preserves separate audience fits for accounts sharing a username across platforms", () => {
  const output = { fits: [fit("tiktok:same"), fit("instagram:same", "  Fits the niche.  ")] };
  assert.deepEqual(parseAudienceFits(output, accounts), [fit("tiktok:same"), fit("instagram:same", "Fits the niche.")]);
});

test("rejects bare handles, duplicate or missing accounts, and invalid reasons and ratings", () => {
  for (const fits of [
    [fit("same"), fit("tiktok:same")],
    [fit("tiktok:same"), fit("tiktok:same")],
    [fit("tiktok:same")],
    [fit("tiktok:same"), fit("instagram:same", "Has 12 followers.")],
    [fit("tiktok:same"), fit("instagram:same", "word ".repeat(21))],
    [fit("tiktok:same"), fit("instagram:same", "Fits the brief.", 11)],
  ]) assert.equal(parseAudienceFits({ fits }, accounts), null);
});
