import "server-only";
import { planBrief } from "../llm/scouting.ts";
import { retrieve } from "../oriane/client.ts";
import { findFixture, findSavedReplay } from "../oriane/fixtures.ts";
import type { OrianeSearchResponse, SearchPlan } from "../oriane/types.ts";
import { createCache, inputHash } from "./cache.ts";
import { analyzeBrief } from "./brief-match.ts";
import { combineBrief } from "./brief-context.ts";
import { anchorPlan, briefSubject, cleanBriefLead, withNicheQueries } from "./plan.ts";
import { incorporateStyle, rankAccounts } from "./rank.ts";
import type { RankedSearch } from "./types.ts";
import { isLocal, videosInRegions } from "./regions.ts";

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
  const ranked = rankAccounts(videosInRegions(search.data.results, regions), asOf, storyline, brief);
  const countries = new Map<string, (string | null)[]>();
  for (const video of search.data.results) {
    const id = `${video.platform}:${video.profileHandle.toLowerCase()}`;
    countries.set(id, [...(countries.get(id) ?? []), video.locationCountryCode]);
  }
  // Confirmed local creators first, original rank order kept within each group.
  const creators = regions.length
    ? [...ranked].sort((a, b) => Number(isLocal(regions, b.bio, countries.get(b.id) ?? []))
      - Number(isLocal(regions, a.bio, countries.get(a.id) ?? [])))
    : ranked;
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
      : replay.result;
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
      plan = withNicheQueries(plan, brief.concepts[0]);
      if (richBrief !== storyline) {
        plan = { ...plan, visualDescription: [plan.visualDescription, visualNotes?.join(", "), answers?.join(", ")]
          .filter(Boolean).join(". ").slice(0, 300) };
      }
      return { plan, search: await retrieve(plan, productImageUrl) };
    });
    result = rankedResult("live", null, plan, search, subjectBrief, brief, regions);
  } catch {
    const fallback = fixtureFallback();
    if (fallback) return fallback;
    throw new SearchUnavailable(502, "Oriane search is temporarily unavailable.");
  }

  return result;
}
