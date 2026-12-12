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
