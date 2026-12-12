import "server-only";
import { assessAudience, planNiches } from "../llm/scouting.ts";
import { retrieve } from "../oriane/client.ts";
import { OrianeHttpError } from "../oriane/retry.ts";
import { findFixture, findSavedReplay } from "../oriane/fixtures.ts";
import type { OrianeSearchResponse, SearchPlan } from "../oriane/types.ts";
import { createCache, inputHash } from "./cache.ts";
import { analyzeBrief } from "./brief-match.ts";
import { combineBrief } from "./brief-context.ts";
import { codeNichePlan, mergeNichePlans, normalizeProductWords } from "./plan.ts";
import { audienceScoring } from "./config.ts";
import { creatorAudienceEvidence, incorporateAudienceFits, incorporateStyle, rankAccounts, rankAudienceAccounts } from "./rank.ts";
import type { AudienceFit, RankedSearch } from "./types.ts";
import { addRegionEvidence, prioritizeRegions, videosInRegions } from "./regions.ts";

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
const cachedAudience = createCache<AudienceFit[] | null>(15 * 60_000);

function rankedResult(
  source: RankedSearch["source"],
  notice: RankedSearch["notice"],
  plan: SearchPlan,
  search: OrianeSearchResponse,
  regions: string[],
  brief?: ReturnType<typeof analyzeBrief>,
): RankedSearch {
  const asOf = search.metadata.timestamp;
  const evidence = videosInRegions(search.data.results, regions);
  const ranked = source === "live" ? rankAudienceAccounts(evidence, asOf) : rankAccounts(evidence, asOf);
  const creators = addRegionEvidence(ranked, evidence, regions);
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
  const result = rankedResult("fixture", notice, fixture.plan, fixture.search, regions);
  return {
    ...result,
    creators: prioritizeRegions(incorporateStyle(result.creators, fixture.groq.style.response.fits)),
    scoring: "hybrid",
  };
}

export async function runSearch({ storyline, productImageUrl, visualNotes, answers, regions = [] }: SearchInput): Promise<RankedSearch> {
  const richBrief = combineBrief(storyline, visualNotes, answers);
  if (process.env.USE_FIXTURES === "true") {
    const replay = findSavedReplay(richBrief);
    if (!replay) return { source: "fixture", notice: "fixture-no-match", plan: null, creators: [], suggestedAngles: [], scoring: "code-only", asOf: null };

    const result = replay.kind === "raw" ? replayFixture(replay.fixture, null, regions)
      : { ...replay.result, creators: addRegionEvidence(replay.result.creators, [], regions) };
    return {
      ...result,
      source: "fixture",
      fixtureLabel: replay.label,
      notice: regions.length && !result.creators.length ? "fixture-region-empty" : null,
    };
  }

  const fixture = findFixture(storyline, productImageUrl);
  const productAnswer = answers?.find((answer) => /^product:\s*\S/i.test(answer))?.replace(/^product:\s*/i, "");
  const subjectBrief = normalizeProductWords(productAnswer || storyline);
  const planningBrief = normalizeProductWords(richBrief);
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

  const key = inputHash([richBrief, [...new Set(regions)].sort()]);
  let result: RankedSearch;
  try {
    const { plan, search } = await cachedRetrieval(key, async () => {
      const baseline = codeNichePlan(brief.plan, brief.productHead, planningBrief, brief.additionalProductHeads);
      const niche = mergeNichePlans(baseline, await planNiches(planningBrief, baseline), brief.productHead, brief.productModifiers);
      const plan = { ...brief.plan, niche, visualDescription: niche.visualDescription };
      return { plan, search: await retrieve(plan, undefined, regions) };
    });
    result = rankedResult("live", null, plan, search, regions, brief);
  } catch (error) {
    console.warn("Oriane search failed:", error instanceof OrianeHttpError ? error.status : error instanceof Error ? error.name : "unknown");
    const fallback = fixtureFallback();
    if (fallback) return fallback;
    throw new SearchUnavailable(502, "Oriane search is temporarily unavailable.");
  }

  if (!process.env.GROQ_API_KEY || !result.creators.length) return result;
  const evidence = creatorAudienceEvidence(result.creators, audienceScoring.batchSize);
  const fits = await cachedAudience(inputHash([key, evidence]), () => assessAudience(richBrief, evidence));
  return fits ? { ...result, scoring: "hybrid", creators: prioritizeRegions(incorporateAudienceFits(result.creators, fits)) } : result;
}
