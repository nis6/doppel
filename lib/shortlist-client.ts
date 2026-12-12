import type { SearchInput } from "./engine/pipeline.ts";
import type { RankedSearch } from "./engine/types.ts";
import type { CampaignPack } from "./engine/campaign-pack.ts";

export type { SearchInput, RankedSearch };
export type { ProofVideo, RankedAccount, ScoreBreakdown, ScoreWeights } from "./engine/types.ts";

export interface OutreachInput extends SearchInput {
  kind?: "outreach";
  creatorId: string;
  proofVideoId?: string;
}

export interface OutreachDraft {
  draft: string;
  mode: "fixture" | "groq" | "template";
  proof: { id: string; url: string };
}

export class ShortlistApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ShortlistApiError";
    this.status = status;
  }
}

async function post<T>(
  route: "/api/search" | "/api/score" | "/api/campaign" | "/api/campaign-pack",
  input: SearchInput,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(route, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal,
  });

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const message = body && typeof body === "object" && "error" in body
      && typeof body.error === "string" ? body.error : "The request could not be completed.";
    throw new ShortlistApiError(message, response.status);
  }

  return response.json() as Promise<T>;
}

export function searchShortlist(input: SearchInput, signal?: AbortSignal) {
  return post<RankedSearch>("/api/search", input, signal);
}

export function scoreShortlist(input: SearchInput, signal?: AbortSignal) {
  return post<RankedSearch>("/api/score", input, signal);
}

export function requestOutreach(input: OutreachInput, signal?: AbortSignal) {
  return post<OutreachDraft>("/api/campaign", input, signal);
}

export function requestCampaignPack(input: SearchInput, signal?: AbortSignal) {
  return post<CampaignPack>("/api/campaign-pack", input, signal);
}
