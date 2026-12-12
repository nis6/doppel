import type { NichePlan, SearchPlan } from "./types.ts";

export const nicheSearchNames = ["product", "niche_spoken", "niche_caption"] as const;

export function buildNicheSearch(plan: NichePlan, followerRange: SearchPlan["followerRange"]) {
  const phrases = (values: string[]) => ({ includesExactly: { values } });
  const product = phrases(plan.productTerms);
  const productTags = [...new Set(plan.productTerms.map((term) => term.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")))];
  const queries = [
    { name: "product", operator: "or", filters: { transcript: product, caption: product, hashtags: { exactMatch: { values: productTags } } } },
    { name: "niche_spoken", operator: "and", filters: { transcript: phrases(plan.nicheTerms) } },
    { name: "niche_caption", operator: "or", filters: { caption: phrases([...new Set([...plan.nicheTerms, ...plan.nicheHashtags])]), hashtags: { exactMatch: { values: plan.nicheHashtags } } } },
  ];
  return {
    path: "contents/search?projection=default&limit=50&sort=transcriptRelevance,viewsCount",
    body: { operator: "and", filters: { format: { includes: ["video"] }, profileFollowersCount: followerRange }, queries: [{ operator: "or", queries }] },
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
