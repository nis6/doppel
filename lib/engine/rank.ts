import type { OrianeContent } from "../oriane/types.ts";
import { audienceScoring, scoringConfig } from "./config.ts";
import { nicheSearchNames } from "../oriane/query.ts";
import { briefEvidence, isOfficialAccount } from "./creator-evidence.ts";
import { matchBrief, type analyzeBrief } from "./brief-match.ts";
import { isLocal } from "./regions.ts";
import type {
  AudienceFit, AudienceMetrics, AudienceScoreComponent, ProofVideo, RankedAccount, ScoreBreakdown, ScoreComponent, ScoreWeights, StyleEvidence, StyleFit,
} from "./types.ts";

const components = Object.keys(scoringConfig.weights) as ScoreComponent[];
const dayMs = 86_400_000;
const round = (value: number) => Math.round(value * 100) / 100;
const categoryWeights = { styleFit: 0, retrievalRelevance: 25, performance: 50, productMention: 13, consistency: 7, recency: 5 };

function categoryScore(breakdown: ScoreBreakdown, official: boolean) {
  const score = Object.entries(categoryWeights).reduce((sum, [key, weight]) =>
    sum + (breakdown[key as keyof ScoreBreakdown] ?? 0) * weight / 100, 0);
  const factor = official ? 0.5 : 1;
  return { score: round(score * factor), appliedWeights: categoryWeights };
}

function reach(views: number | null, followers: number) {
  return 100 * (0.7 * Math.min(1, Math.log10(1 + Math.max(0, views ?? 0)) / 7)
    + 0.3 * Math.min(1, Math.log10(1 + Math.max(0, followers)) / 7)) / (views === null ? 0.3 : 1);
}

function identity(video: OrianeContent) {
  return `${video.platform}:${video.profileHandle.toLowerCase()}`;
}

function getPostUrl(video: OrianeContent) {
  const id = encodeURIComponent(video.platformId);
  if (video.platform === "tiktok") {
    return `https://www.tiktok.com/@${encodeURIComponent(video.profileHandle)}/video/${id}`;
  }
  if (video.platform === "instagram") {
    return `https://www.instagram.com/${video.platformType === "reel" ? "reel" : "p"}/${id}/`;
  }
  return `https://www.youtube.com/watch?v=${id}`;
}

function proof(video: OrianeContent): ProofVideo {
  return {
    id: video.id,
    platform: video.platform,
    platformId: video.platformId,
    url: getPostUrl(video),
    title: video.title,
    caption: video.caption,
    thumbnailMediaUrl: video.thumbnailMediaUrl,
    publishedAt: video.publishedAt,
    viewsCount: video.viewsCount,
    duration: video.media.find((item) => item.type === "video")?.duration ?? null,
    transcript: video.media.find((item) => item.transcript)?.transcript ?? null,
    hashtags: video.hashtags,
    matchedQueries: video.matchedQueries,
  };
}

function median(values: number[]) {
  if (!values.length) return null;
  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function percentile(value: number | null, values: number[]) {
  if (value === null) return 0;
  if (values.length === 1) return 50;
  const lower = values.filter((item) => item < value).length;
  const tied = values.filter((item) => item === value).length;
  return 100 * (lower + (tied - 1) / 2) / (values.length - 1);
}

export function applyWeights(breakdown: ScoreBreakdown) {
  const total = components.reduce((sum, key) => sum + (breakdown[key] === null ? 0 : scoringConfig.weights[key]), 0);
  const appliedWeights = Object.fromEntries(components.map((key) => [
    key, breakdown[key] === null ? 0 : 100 * scoringConfig.weights[key] / total,
  ])) as ScoreWeights;
  const score = components.reduce((sum, key) => sum + (breakdown[key] ?? 0) * appliedWeights[key] / 100, 0);
  return { score: round(score), appliedWeights };
}

function compare(a: RankedAccount, b: RankedAccount) {
  return Number(a.matchType === "partial") - Number(b.matchType === "partial")
    || b.score - a.score || b.scoreBreakdown.retrievalRelevance - a.scoreBreakdown.retrievalRelevance
    || a.id.localeCompare(b.id, "en");
}

export function rankAccounts(results: OrianeContent[], asOf: number, storyline?: string,
  brief?: ReturnType<typeof analyzeBrief>): RankedAccount[] {
  const evidenceFactor = storyline ? briefEvidence(storyline) : () => 1;
  const groups = new Map<string, {
    video: OrianeContent; position: number; factor: number;
    match: Pick<RankedAccount, "matchType" | "matchedConcepts"> & { productMention: boolean };
  }[]>();
  const seen = new Set<string>();
  for (const [position, video] of results.entries()) {
    if (seen.has(video.id)) continue;
    seen.add(video.id);
    const match = brief ? matchBrief(brief, video) : { matchType: "full" as const, matchedConcepts: [], productMention: false };
    if (!match) continue;
    const key = identity(video);
    const group = groups.get(key) ?? [];
    group.push({ video, position, factor: evidenceFactor(video), match });
    groups.set(key, group);
  }
  const candidates = Array.from(groups, ([id, evidence]) => ({
    id,
    evidence,
    performance: median(evidence.flatMap(({ video }) =>
      video.viewsCount !== null && video.profileFollowersCount > 0 ? [video.viewsCount / video.profileFollowersCount] : [])),
  }));
  const performances = candidates.flatMap(({ performance }) => performance === null ? [] : [performance]);

  return candidates.map(({ id, evidence, performance }): RankedAccount => {
    const latest = evidence.toSorted((a, b) => Date.parse(b.video.publishedAt) - Date.parse(a.video.publishedAt))[0].video;
    const ordered = evidence.toSorted((a, b) => Number(a.match.matchType === "partial") - Number(b.match.matchType === "partial")
      || Number(b.match.productMention) - Number(a.match.productMention)
      || b.match.matchedConcepts.length - a.match.matchedConcepts.length || b.factor - a.factor || a.position - b.position);
    const best = ordered[0];
    const bestRank = 1 - best.position / Math.max(1, results.length - 1);
    const matched = new Set(evidence.flatMap(({ video }) => video.matchedQueries));
    const signalRatio = scoringConfig.retrievalSignals.filter((signal) => matched.has(signal)).length
      / scoringConfig.retrievalSignals.length;
    const age = Math.max(0, asOf - Date.parse(latest.publishedAt));
    const { productMention, ...match } = best.match;
    const official = Boolean(brief && isOfficialAccount(latest));
    const views = brief ? median(evidence.flatMap(({ video }) =>
      typeof video.viewsCount === "number" && Number.isFinite(video.viewsCount) ? [video.viewsCount] : [])) : null;
    const scoreBreakdown: ScoreBreakdown = {
      styleFit: null,
      retrievalRelevance: brief
        ? round(match.matchType === "partial" ? 45 : Math.min(100, 85 + 5 * (new Set(ordered.flatMap(({ match }) => match.matchedConcepts)).size - 1)))
        : round((70 * signalRatio + 30 * bestRank) * best.factor),
      performance: round(brief ? reach(views, latest.profileFollowersCount) : percentile(performance, performances)),
      ...(brief && { productMention: productMention ? 100 : 0 }),
      consistency: round(Math.min(evidence.length / scoringConfig.matchingVideoCap, 1) * 100),
      recency: Number.isFinite(age) ? round(100 * 2 ** (-age / (scoringConfig.recencyHalfLifeDays * dayMs))) : 0,
    };
    return {
      ...match,
      ...(brief && { categoryMatch: {
        productMention,
        reason: (productMention ? `A proof clip mentions ${new Intl.ListFormat("en").format(match.matchedConcepts)}.`
          : match.matchType === "partial" ? `The proof clips match part of the brief: ${new Intl.ListFormat("en").format(match.matchedConcepts)}.`
          : `Category fit: ${new Intl.ListFormat("en").format(match.matchedConcepts)}. No direct product mention found in these clips.`)
          + (official ? " This account looks like an official brand account and was ranked lower." : ""),
      } }),
      id,
      handle: latest.profileHandle,
      displayName: latest.profileDisplayName,
      platform: latest.platform,
      followersCount: latest.profileFollowersCount,
      profilePictureUrl: latest.profilePictureUrl,
      bio: latest.profileBio,
      verified: latest.profileVerified,
      ...(brief ? categoryScore(scoreBreakdown, official) : applyWeights(scoreBreakdown)),
      scoreMode: "code-only",
      scoreBreakdown,
      styleReason: null,
      matchingVideoCount: evidence.length,
      proofVideos: ordered.map(({ video }) => proof(video)),
    };
  }).sort(compare);
}

export function shortlistStyleEvidence(accounts: RankedAccount[]): StyleEvidence[] {
  return creatorAudienceEvidence(accounts, scoringConfig.styleBatchSize);
}

export function creatorAudienceEvidence(accounts: RankedAccount[], limit: number): StyleEvidence[] {
  return accounts.slice(0, limit).map((account) => {
    const videos = account.proofVideos.slice(0, 3);
    return {
      id: account.id,
      handle: account.handle,
      platform: account.platform,
      bio: account.bio?.slice(0, 280) ?? null,
      captions: videos.flatMap((video) => video.caption ? [video.caption.slice(0, 120)] : []),
      transcript: videos.find((video) => video.transcript)?.transcript?.slice(0, 200) ?? null,
      hashtags: [...new Set(videos.flatMap((video) => video.hashtags))].slice(0, 12),
    };
  });
}

function applyAudienceWeights(metrics: AudienceMetrics) {
  const keys = Object.keys(audienceScoring.weights) as AudienceScoreComponent[];
  const total = keys.reduce((sum, key) => sum + (metrics[key] === null ? 0 : audienceScoring.weights[key]), 0);
  const weights = Object.fromEntries(keys.map((key) => [key, metrics[key] === null ? 0 : 100 * audienceScoring.weights[key] / total])) as Record<AudienceScoreComponent, number>;
  const score = round(keys.reduce((sum, key) => sum + (metrics[key] ?? 0) * weights[key] / 100, 0));
  return { score, weights };
}

function compareAudience(a: RankedAccount, b: RankedAccount) {
  return Number(b.scoreMode === "hybrid") - Number(a.scoreMode === "hybrid")
    || b.score - a.score || a.id.localeCompare(b.id, "en");
}

export function rankAudienceAccounts(results: OrianeContent[], asOf: number) {
  const eligible = results.filter((clip) => clip.matchedQueries.some((name) => nicheSearchNames.some((key) => key === name)));
  const accounts = rankAccounts(eligible, asOf);
  const reach = accounts.map((account) => Math.log1p(Math.max(0, account.followersCount)));
  return accounts.map((account, index): RankedAccount => {
    const subSearches = [...new Set(account.proofVideos.flatMap((clip) => clip.matchedQueries))]
      .filter((name) => nicheSearchNames.some((key) => key === name));
    const isProduct = subSearches.includes("product");
    const breakdown = {
      audienceFit: null,
      reach: round(percentile(reach[index], reach)),
      performance: account.scoreBreakdown.performance,
      relevance: isProduct ? 100 : subSearches.length >= 2 ? 70 : 45,
      recency: account.scoreBreakdown.recency,
    };
    const { score, weights } = applyAudienceWeights(breakdown);
    return {
      ...account, score, matchType: isProduct ? "product" : "niche",
      proofVideos: account.proofVideos.toSorted((a, b) => Number(b.matchedQueries.includes("product")) - Number(a.matchedQueries.includes("product"))),
      audienceScore: { breakdown, weights, subSearches,
        reason: isProduct ? "A proof clip matches your product terms."
          : "These clips match the kind of content in your niche." },
    };
  }).sort(compareAudience);
}

export function incorporateAudienceFits(accounts: RankedAccount[], fits: AudienceFit[], regions: string[] = [], clips: OrianeContent[] = []) {
  const byId = new Map(fits.map((fit) => [fit.handle, fit]));
  const ranked = accounts.map((account): RankedAccount => {
    const fit = byId.get(account.id);
    if (!account.audienceScore || !fit) return account;
    const breakdown = { ...account.audienceScore.breakdown, audienceFit: round(fit.nicheFit_0_to_10 * 10) };
    const { score, weights } = applyAudienceWeights(breakdown);
    return { ...account, score, scoreMode: "hybrid",
      audienceScore: { ...account.audienceScore, breakdown, weights, reason: fit.reason } };
  }).sort(compareAudience);
  if (!regions.length) return ranked;
  const countries = new Map<string, (string | null)[]>();
  for (const clip of clips) {
    const id = identity(clip);
    const codes = countries.get(id) ?? [];
    codes.push(clip.locationCountryCode);
    countries.set(id, codes);
  }
  return ranked.sort((a, b) => Number(isLocal(regions, b.bio, countries.get(b.id) ?? []))
    - Number(isLocal(regions, a.bio, countries.get(a.id) ?? [])));
}

export function incorporateStyle(accounts: RankedAccount[], fits: StyleFit[]) {
  const byId = new Map(fits.map((fit) => [fit.handle, fit]));
  return accounts.map((account): RankedAccount => {
    const fit = byId.get(account.id);
    if (!fit) return account;
    const scoreBreakdown = { ...account.scoreBreakdown, styleFit: round(fit.fit_0_to_10 * 10) };
    return {
      ...account,
      ...applyWeights(scoreBreakdown),
      scoreMode: "hybrid",
      scoreBreakdown,
      styleReason: fit.reason,
    };
  }).sort(compare);
}
