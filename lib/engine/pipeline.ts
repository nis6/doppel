import "server-only";
import { assessStyle, planBrief } from "../llm/scouting.ts";
import { retrieve, retrieveText } from "../oriane/client.ts";
import { findFixture, findSavedReplay } from "../oriane/fixtures.ts";
import type { OrianeSearchResponse, SearchPlan } from "../oriane/types.ts";
import { createCache, inputHash } from "./cache.ts";
import { analyzeBrief, broadenEmptySearch } from "./brief-match.ts";
import { combineBrief } from "./brief-context.ts";
import { anchorPlan, briefSubject, cleanBriefLead } from "./plan.ts";
import { incorporateStyle, rankAccounts, shortlistStyleEvidence } from "./rank.ts";
import type { RankedSearch, StyleFit } from "./types.ts";
import { videosInRegions } from "./regions.ts";

export interface SearchInput {
  storyline: string;
  productImageUrl?: string;
  visualNotes?: string[];
  answers?: string[];
  regions?: string[];
}

export class SearchUnavailable extends Error {
  constructor(readonly status: 502 | 503, message: string) {
    super(message);
  }
}

const cachedRetrieval = createCache<{ plan: SearchPlan; search: OrianeSearchResponse }>(15 * 60_000);
const cachedStyle = createCache<StyleFit[] | null>(15 * 60_000);

function rankedResult(
  source: RankedSearch["source"],
  notice: RankedSearch["notice"],
  plan: SearchPlan,
  search: OrianeSearchResponse,
  storyline?: string,
  brief?: ReturnType<typeof analyzeBrief>,
  regions: string[] = [],
): RankedSearch {
  const asOf = search.metadata.timestamp;
  const creators = rankAccounts(videosInRegions(search.data.results, regions), asOf, storyline, brief);
  return {
    source,
    notice,
    plan,
    creators,
    suggestedAngles: creators.length || regions.length ? [] : brief?.suggestions ?? [],
    scoring: "code-only",
    asOf: new Date(asOf).toISOString(),
  };
}

function replayFixture(fixture: NonNullable<ReturnType<typeof findFixture>>, notice: RankedSearch["notice"], regions: string[]): RankedSearch {
  const result = rankedResult("fixture", notice, fixture.plan, fixture.search, undefined, undefined, regions);
  if (regions.length) return result;
  return {
    ...result,
    creators: incorporateStyle(result.creators, fixture.groq.style.response.fits),
    scoring: "hybrid",
  };
}

export async function runSearch({ storyline, productImageUrl, visualNotes, answers, regions = [] }: SearchInput): Promise<RankedSearch> {
  const richBrief = combineBrief(storyline, visualNotes, answers);
  if (process.env.USE_FIXTURES === "true") {
    const replay = findSavedReplay(richBrief);
    if (!replay) return { source: "fixture", notice: "fixture-no-match", plan: null, creators: [], suggestedAngles: [], scoring: "code-only", asOf: null };

    // Ranked exports have no clip location data; their proof is eligible only under Anywhere.
    const result = replay.kind === "raw" ? replayFixture(replay.fixture, null, regions)
      : { ...replay.result, creators: regions.length ? [] : replay.result.creators };
    return {
      ...result,
      source: "fixture",
      fixtureLabel: replay.label,
      notice: regions.length && !result.creators.length ? "fixture-region-empty" : null,
    };
  }

  const fixture = findFixture(storyline, productImageUrl);
  const productAnswer = answers?.find((answer) => /^product:\s*\S/i.test(answer))?.replace(/^product:\s*/i, "");
  const subjectBrief = productAnswer || storyline;
  const brief = analyzeBrief(subjectBrief);
  if (!brief.concepts.length) {
    return { source: "live", notice: null, plan: null, creators: [], suggestedAngles: brief.suggestions,
      scoring: "code-only", asOf: null };
  }
  const fixtureFallback = () => fixture
    ? replayFixture(fixture, "fixture-live-fallback", regions)
    : null;
  if (!process.env.ORIANE_API_KEY) {
    const fallback = fixtureFallback();
    if (fallback) return fallback;
    throw new SearchUnavailable(503, "Live search is not configured.");
  }

  const key = inputHash([richBrief, productImageUrl]);
  let result: RankedSearch;
  try {
    const { plan, search } = await cachedRetrieval(key, async () => {
      const baseline = brief.plan;
      const proposed = await planBrief(combineBrief(cleanBriefLead(storyline), visualNotes, answers),
        Boolean(productImageUrl), baseline.spokenKeywords);
      let plan = proposed && !brief.isMashup ? anchorPlan(proposed, baseline, briefSubject(subjectBrief)) : baseline;
      if ((!proposed || brief.isMashup) && richBrief !== storyline) {
        plan = { ...plan, visualDescription: [plan.visualDescription, visualNotes?.join(", "), answers?.join(", ")]
          .filter(Boolean).join(". ").slice(0, 300) };
      }
      return broadenEmptySearch(brief, plan, await retrieve(plan, productImageUrl), retrieveText);
    });
    result = rankedResult("live", null, plan, search, subjectBrief, brief, regions);
  } catch {
    const fallback = fixtureFallback();
    if (fallback) return fallback;
    throw new SearchUnavailable(502, "Oriane search is temporarily unavailable.");
  }

  if (!process.env.GROQ_API_KEY || !result.creators.length) return result;
  const evidence = shortlistStyleEvidence(result.creators);
  const styleKey = inputHash([richBrief, evidence]);
  const fits = await cachedStyle(styleKey, () => assessStyle(richBrief, evidence), (response) => response !== null);
  return fits
    ? { ...result, creators: incorporateStyle(result.creators, fits), scoring: "hybrid" }
    : result;
}
