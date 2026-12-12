export const scoringConfig = {
  weights: {
    styleFit: 30,
    retrievalRelevance: 25,
    performance: 20,
    consistency: 15,
    recency: 10,
  },
  matchingVideoCap: 5,
  recencyHalfLifeDays: 90,
  styleBatchSize: 10,
  retrievalSignals: ["visual", "transcript", "caption"],
} as const;

export const audienceScoring = {
  weights: { audienceFit: .35, reach: .20, performance: .20, relevance: .15, recency: .10 },
  batchSize: 15,
} as const;
