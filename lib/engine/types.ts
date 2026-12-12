import type { Platform, SearchPlan } from "../oriane/types.ts";
import type { audienceScoring, scoringConfig } from "./config.ts";

export type ScoreComponent = keyof typeof scoringConfig.weights;

export interface ScoreBreakdown {
  styleFit: number | null;
  productMention?: number;
  retrievalRelevance: number;
  performance: number;
  consistency: number;
  recency: number;
}

export type ScoreWeights = Record<ScoreComponent, number> & { productMention?: number };
export type AudienceScoreComponent = keyof typeof audienceScoring.weights;
export type AudienceMetrics = Record<Exclude<AudienceScoreComponent, "audienceFit">, number> & { audienceFit: number | null };
export interface AudienceFit { handle: string; nicheFit_0_to_10: number; reason: string }

export interface ProofVideo {
  id: string;
  platform: Platform;
  platformId: string;
  url: string;
  title: string | null;
  caption: string | null;
  thumbnailMediaUrl: string | null;
  publishedAt: string;
  viewsCount: number | null;
  duration: number | null;
  transcript: string | null;
  hashtags: string[];
  matchedQueries: string[];
}

export interface RankedAccount {
  matchType: "full" | "partial" | "product" | "niche";
  matchedConcepts: string[];
  categoryMatch?: { productMention: boolean; reason: string };
  regionEvidence?: { kind: "posted" | "mention" | "unknown"; label: string };
  audienceScore?: { breakdown: AudienceMetrics; weights: Record<AudienceScoreComponent, number>; subSearches: string[]; reason: string };
  id: string;
  handle: string;
  displayName: string | null;
  platform: Platform;
  followersCount: number;
  profilePictureUrl: string | null;
  bio: string | null;
  verified: boolean;
  score: number;
  scoreMode: "hybrid" | "code-only";
  scoreBreakdown: ScoreBreakdown;
  appliedWeights: ScoreWeights;
  styleReason: string | null;
  matchingVideoCount: number;
  proofVideos: ProofVideo[];
}

export interface RankedSearch {
  suggestedAngles: string[];
  source: "fixture" | "live";
  notice: "fixture-no-match" | "fixture-region-empty" | "fixture-live-fallback" | null;
  fixtureLabel?: string;
  plan: SearchPlan | null;
  creators: RankedAccount[];
  scoring: "hybrid" | "code-only";
  asOf: string | null;
}

export interface StyleEvidence {
  id: string;
  handle: string;
  platform: Platform;
  bio: string | null;
  captions: string[];
  transcript: string | null;
  hashtags: string[];
}

export interface StyleFit {
  handle: string;
  fit_0_to_10: number;
  reason: string;
}
