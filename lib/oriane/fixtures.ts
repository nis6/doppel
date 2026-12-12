import "server-only";
import dubaiChocolate from "../../fixtures/dubai-chocolate-groq.json";
import savedRankedSearches from "../../fixtures/saved-ranked-searches.json";
import type { RankedSearch, StyleFit } from "../engine/types.ts";
import type { SearchFixture } from "./types.ts";

interface GroqFixture extends SearchFixture {
  groq: {
    planModel: string;
    style: { model: string; response: { fits: StyleFit[] } };
    outreach: { model: string; creatorId: string; proofVideoId: string; response: string };
  };
}

export const demoFixture = dubaiChocolate as GroqFixture;

const importedSearches = savedRankedSearches as Record<keyof typeof savedRankedSearches, RankedSearch>;
const rankedReplays = [
  { label: "Mango hot sauce lip gloss", storyline: "spicy mango hot sauce lip gloss", terms: /\blip[\s-]+gloss\b/i },
  { label: "Pizza-scented dog perfume", storyline: "luxury dog perfume that smells like pizza", terms: /\b(?:dog|dogs|puppy|pup|pet)\b/i, qualifier: /\b(?:perfume|fragrance|cologne|scent)\b/i },
  { label: "Sentient sourdough starter", storyline: "a sentient sourdough starter subscription for lonely millennials", terms: /\bsourdough\b/i },
  { label: "Glow-in-the-dark kombucha", storyline: "glow-in-the-dark kombucha for goth cats", terms: /\bkombucha\b/i },
  { label: "Quirky pickle brand", storyline: "I am launching a quirky pickle brand", terms: /\bpickles?\b/i },
] as const;

const dubaiReplay = { label: "Dubai chocolate", storyline: demoFixture.storyline, terms: /\b(?:dubai|pistachios?|kataifi|chocolate)\b/i };

export const savedSearchExamples = [dubaiReplay, ...rankedReplays].map(({ label, storyline }) => ({ label, storyline }));

export function findSavedReplay(brief: string) {
  const match = rankedReplays.find((replay) => replay.terms.test(brief)
    && (!("qualifier" in replay) || replay.qualifier.test(brief)));
  if (match) return { kind: "ranked" as const, label: match.label, result: importedSearches[match.storyline] };
  if (dubaiReplay.terms.test(brief)) return { kind: "raw" as const, label: dubaiReplay.label, fixture: demoFixture };
}

export function findFixture(storyline: string, productImageUrl?: string) {
  return !productImageUrl && storyline.toLowerCase().replace(/\s+/g, " ").trim() === demoFixture.storyline.toLowerCase()
    ? demoFixture
    : undefined;
}

export function findSavedOutreach(storyline: string, productImageUrl: string | undefined, creatorId: string, proofVideoId: string) {
  const saved = findFixture(storyline, productImageUrl)?.groq.outreach;
  return saved?.creatorId === creatorId && saved.proofVideoId === proofVideoId ? saved.response : undefined;
}
