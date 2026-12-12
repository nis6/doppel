/* eslint-disable @next/next/no-img-element */
import { ArrowUpRight, Clapperboard, Play, ScanLine } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import type { ProofVideo, RankedAccount, ScoreBreakdown } from "../lib/shortlist-client";
import type { AudienceScoreComponent } from "../lib/engine/types";
import { Mascot } from "./mascot";

export const platforms = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube" };
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const exact = new Intl.NumberFormat("en");
const scoreNumber = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const criteria = [
  ["styleFit", "Style fit", "How closely the creator’s style matches the brief."],
  ["retrievalRelevance", "Relevance", "Matched visuals, spoken words, or captions, plus how high the posts appeared in search."],
  ["performance", "Performance", "Typical views relative to followers, compared with the other creators in these results."],
  ["consistency", "Consistency", "How many posts matched the brief, up to five."],
  ["recency", "Recency", "How recently the creator published their newest matching post."],
] as const satisfies readonly (readonly [keyof ScoreBreakdown, string, string])[];
const categoryCriteria = [
  ["performance", "Reach", "Median views on the matching clips and the account’s follower count, log-scaled so outsized accounts don’t dominate."],
  ["retrievalRelevance", "Category fit", "Evidence of the product or relevant creator niches in the matching clips."],
  ["productMention", "Product mention", "A bonus for direct product evidence. A creator can be a full twin without it."],
  criteria[3],
  criteria[4],
] as const satisfies readonly (readonly [keyof ScoreBreakdown, string, string])[];
const audienceCriteria = [
  ["audienceFit", "Audience fit", "How well the creator’s content and apparent audience suit your brief."],
  ["reach", "Reach", "Follower count, log-scaled and compared with the creators in this shortlist."],
  ["performance", "Performance", "Median views per follower on matching clips, compared with the shortlist."],
  ["relevance", "Relevance", "A product match or evidence across niche searches."],
  criteria[4],
] as const satisfies readonly (readonly [AudienceScoreComponent, string, string])[];

function ScoreBar({ label, value, weight, explanation, expanded, tooltipWeight = false }: {
  label: string;
  value: number | null;
  weight: number;
  explanation: string;
  expanded: boolean;
  tooltipWeight?: boolean;
}) {
  return (
    <div className="score-row" title={tooltipWeight ? `${explanation} Weight: ${scoreNumber.format(weight)}%.` : explanation}>
      <span>{label}</span>
      <span className="score-track" aria-hidden="true">
        <span style={{ width: `${value ?? 0}%` }} />
      </span>
      <span className="score-value" data-unscored={value === null} aria-label={!expanded && value === null ? "Not scored" : undefined}>
        {value === null ? expanded ? "Not scored" : "—" : scoreNumber.format(value)}
      </span>
      {expanded && <span className="score-weight" aria-label={`${scoreNumber.format(weight)} percent weight`}>{scoreNumber.format(weight)}%</span>}
    </div>
  );
}

function ProfileImage({ creator }: { creator: RankedAccount }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const url = creator.profilePictureUrl;
  const initials = Array.from(creator.handle.replace(/^[^\p{L}\p{N}]+/u, "")).slice(0, 2).join("").toUpperCase();

  return (
    <span className="avatar" aria-hidden="true">
      <span>{initials || creator.handle}</span>
      {url && url !== failedUrl &&
        <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" data-loaded={loadedUrl === url}
          onLoad={() => setLoadedUrl(url)} onError={() => setFailedUrl(url)} />}
    </span>
  );
}

export function ProofVideoTile({ video, handle, index, compactTile }: { video: ProofVideo; handle: string; index: number; compactTile: boolean }) {
  const [failed, setFailed] = useState(false);
  const published = new Date(video.publishedAt);
  const publishedLabel = Number.isFinite(published.getTime()) ? date.format(published) : "Date unavailable";

  return (
    <a className="proof-tile" href={video.url} target="_blank" rel="noreferrer"
      aria-label={`Watch video ${index + 1} by @${handle} on ${platforms[video.platform]} (opens in a new tab)`}>
      <span className={`proof-image${compactTile && (!video.thumbnailMediaUrl || failed) ? " proof-unavailable" : ""}`}>
        {video.thumbnailMediaUrl && !failed
          ? <img src={video.thumbnailMediaUrl} loading="lazy" referrerPolicy="no-referrer" alt="" onError={() => setFailed(true)} />
          : <span className="no-thumbnail"><Clapperboard size={22} aria-hidden="true" /> No preview</span>}
        <span className="play" aria-hidden="true"><Play size={13} fill="currentColor" /></span>
        <ArrowUpRight size={15} className="proof-arrow" aria-hidden="true" />
      </span>
      <span className="proof-meta">
        <strong title={video.viewsCount !== null ? exact.format(video.viewsCount) : undefined}>{video.viewsCount !== null ? `${compact.format(video.viewsCount)} views` : "Views unavailable"}</strong>
        <time dateTime={video.publishedAt}>{publishedLabel}</time>
      </span>
    </a>
  );
}

function matchRationale(creator: RankedAccount) {
  if (creator.audienceScore) return creator.audienceScore.reason;
  if (creator.categoryMatch) return creator.categoryMatch.reason;
  if (creator.matchType === "partial") return `The clips match part of your brief: ${new Intl.ListFormat("en").format(creator.matchedConcepts)}.`;
  if (creator.styleReason) return creator.styleReason;
  const signals = new Set(creator.proofVideos.flatMap((video) => video.matchedQueries));
  const labels = [["visual", "visual cues"], ["transcript", "spoken words"], ["caption", "captions or hashtags"]]
    .filter(([signal]) => signals.has(signal)).map(([, label]) => label);
  const count = creator.matchingVideoCount;
  const videos = `${count} matching ${count === 1 ? "video" : "videos"}`;
  return labels.length
    ? `We found ${videos}. The clips shown matched your brief through ${new Intl.ListFormat("en").format(labels)}.`
    : `We found ${videos} for this brief. Watch the proof clips to see whether the creator feels like a fit.`;
}

export function CreatorCard({ creator, rank, detailAction, expanded = false }: {
  creator: RankedAccount; rank: number; detailAction?: ReactNode; expanded?: boolean;
}) {
  const nameId = useId();
  const clips = expanded ? creator.proofVideos : creator.proofVideos.slice(0, 3);
  const categoryScoring = creator.scoreBreakdown.productMention !== undefined;
  const audience = creator.audienceScore;
  const scoreCriteria = categoryScoring ? categoryCriteria : criteria;
  return (
    <article className={`creator-card${audience ? " audience-card" : ""}`} aria-labelledby={nameId}>
      <header className="creator-head">
        <span className="rank-badge" aria-label={`Rank ${rank}`}>{String(rank).padStart(2, "0")}</span>
        <ProfileImage creator={creator} />
        <div className="identity">
          <h3 id={nameId}>{creator.displayName?.trim() || `@${creator.handle}`}</h3>
          <div className="identity-meta"><span>@{creator.handle}</span><span className="platform">{platforms[creator.platform]}</span>
            <span title={exact.format(creator.followersCount)}>{compact.format(creator.followersCount)} followers</span>
            {creator.matchType === "partial" && <span className="platform">Partial twin</span>}
            {creator.matchType === "product" && <span className="platform product-match">Mentioned your product</span>}
            {creator.matchType === "niche" && <span className="platform niche-match">Fits your niche</span>}
            {creator.regionEvidence && <span className="platform">{creator.regionEvidence.label}</span>}</div>
        </div>
        <div className="match-score">
          {rank === 1 && !expanded && creator.matchType !== "partial" && <Mascot pose="celebrate" className="match-mascot" />}
          <span className="eyebrow">Fit score</span>
          <strong>{scoreNumber.format(creator.score)} <small>/ 100</small></strong>
          {!expanded && <span className="score-track overall-score-track" aria-hidden="true"><span style={{ width: `${creator.score}%` }} /></span>}
        </div>
      </header>
      <div className="creator-body">
        <div className="creator-reading">
          <div className="rationale">
            <h4><ScanLine size={16} aria-hidden="true" /> {creator.matchType === "partial" ? "What this clip matches" : "Why they’re your twin"}</h4>
            <p>{matchRationale(creator)}</p>
            {audience && creator.scoreMode === "hybrid" && <span className="rationale-source">Audience assessment from Groq, based on creator evidence</span>}
            {creator.styleReason && creator.matchType !== "partial" && <span className="rationale-source">Style assessment from Groq, based on creator evidence</span>}
          </div>
          <div className="score-breakdown">
            <div className="score-row score-heading"><h4>Score breakdown</h4>{expanded && !audience && <><span></span><span>Score</span><span>Weight</span></>}</div>
            {audience ? audienceCriteria.map(([key, label, explanation]) =>
              <ScoreBar key={key} label={label} value={audience.breakdown[key]} weight={audience.weights[key]} explanation={explanation} expanded={false} tooltipWeight />)
              : scoreCriteria.map(([key, label, explanation]) =>
              <ScoreBar key={key} label={label} value={creator.scoreBreakdown[key] ?? null} weight={creator.appliedWeights[key] ?? 0} explanation={explanation} expanded={expanded} />)}
            {creator.scoreMode === "code-only" && <p className="score-note"><strong>Code-only score</strong> · {audience
              ? "Audience fit wasn’t assessed. The other signals make up the score."
              : categoryScoring
              ? "Reach carries the most weight. Product mentions are a bonus."
              : "Style wasn’t scored. The other signals make up the full score."}</p>}
            <details className="score-help" open={expanded || undefined}>
              <summary>What do these scores mean?</summary>
              <p>Each score is out of 100. Weight shows how much it counts toward the final fit score.{categoryScoring
                && " Suspected official brand accounts are ranked lower."}</p>
              <dl>{audience ? audienceCriteria.map(([key, label, explanation]) => <div key={key}><dt>{label} ({scoreNumber.format(audience.weights[key])}% weight)</dt><dd>{explanation}</dd></div>)
                : scoreCriteria.map(([key, label, explanation]) => <div key={key}><dt>{label}{!expanded && ` (${scoreNumber.format(creator.appliedWeights[key] ?? 0)}% weight)`}</dt><dd>{explanation}</dd></div>)}</dl>
            </details>
          </div>
        </div>
        <section className="proof" aria-label="Proof videos">
          <div className="proof-heading"><h4>Proof clips</h4><span>{clips.length} shown</span></div>
          {clips.length ? <div className="proof-grid">
            {clips.map((video, index) => <ProofVideoTile key={video.id} video={video} handle={creator.handle} index={index} compactTile={!expanded} />)}
          </div> : <p className="score-note">No proof clips are available for this creator.</p>}
        </section>
      </div>
      {detailAction && <footer className="creator-action">{detailAction}</footer>}
    </article>
  );
}
