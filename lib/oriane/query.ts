import type { SearchPlan } from "./types.ts";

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
