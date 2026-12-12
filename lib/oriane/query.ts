import type { NichePlan, SearchPlan } from "./types.ts";
import { regionSearchTerms } from "../engine/regions.ts";

export const nicheSearchNames = ["product", "niche_spoken", "niche_caption"] as const;
export const nicheResultLimit = 50;

export function buildNicheSearch(plan: NichePlan, followerRange: SearchPlan["followerRange"], regions: string[] = [], limit = nicheResultLimit) {
  const phrases = (values: string[]) => ({ includesExactly: { values } });
  const product = phrases(plan.productTerms);
  const productTags = plan.productTerms.map((term) => term.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""));
  const queries = [
    { name: "product", operator: "or", filters: { transcript: product, caption: product, hashtags: { exactMatch: { values: productTags } } } },
    { name: "niche_spoken", operator: "and", filters: { transcript: phrases(plan.nicheTerms) } },
    { name: "niche_caption", operator: "or", filters: { caption: phrases([...new Set([...plan.nicheTerms, ...plan.nicheHashtags])]), hashtags: { exactMatch: { values: plan.nicheHashtags } } } },
  ];
  const { terms, hashtags } = regionSearchTerms(regions);
  const location = phrases(terms);
  return {
    path: `contents/search?projection=default&limit=${limit}&sort=transcriptRelevance,viewsCount`,
    body: { operator: "and", filters: { format: { includes: ["video"] }, profileFollowersCount: followerRange },
      queries: [{ operator: "or", queries }, ...(regions.length ? [{
        operator: "or", filters: { locationCountryCode: { includes: regions }, transcript: location, caption: location,
          profileBio: location, hashtags: { exactMatch: { values: hashtags } } },
      }] : [])] as const },
  };
}

export function buildSearch(plan: SearchPlan, assetId?: string) {
  const spoken = { includesExactly: { values: plan.spokenKeywords } };
  const queries = [
    { name: "transcript", operator: "and", filters: { transcript: spoken } },
    {
      name: "caption",
      operator: "or",
      filters: {
        caption: spoken,
        ...(plan.hashtags.length ? { hashtags: { exactMatch: { values: plan.hashtags } } } : {}),
      },
    },
    ...(assetId
      ? [{
          name: "visual",
          operator: "and",
          filters: { visualSimilarity: { includes: { values: [{ assetId, minScore: 0.36 }] } } },
        }]
      : []),
  ];
  const params = new URLSearchParams({
    projection: "default",
    limit: "36",
    sort: assetId ? "transcriptRelevance,visualSimilarity,viewsCount" : "transcriptRelevance,viewsCount",
  });
  return {
    path: `contents/search?${params}`,
    body: {
      operator: "and",
      filters: { format: { includes: ["video"] }, profileFollowersCount: plan.followerRange },
      queries: [{ operator: "or", queries }],
    },
  };
}
