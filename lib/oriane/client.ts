import "server-only";
import type { OrianeSearchResponse, SearchPlan } from "./types.ts";
import { buildNicheSearch, buildSearch, nicheResultLimit } from "./query.ts";
import { videosInRegions } from "../engine/regions.ts";
import { OrianeHttpError, retryOriane } from "./retry.ts";

async function post<T>(path: string, body: unknown, signal: AbortSignal): Promise<T> {
  const response = await fetch(`https://connect.oriane.xyz/rest/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.ORIANE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal,
    cache: "no-store",
  });
  if (!response.ok) throw new OrianeHttpError(response.status);
  return response.json() as Promise<T>;
}
export async function retrieve(plan: SearchPlan, productImageUrl?: string, regions: string[] = []) {
  if (plan.niche) {
    const niche = plan.niche;
    const search = (regions: string[], limit: number) => {
      const query = buildNicheSearch(niche, plan.followerRange, regions, limit);
      return retryOriane((signal) => post<OrianeSearchResponse>(query.path, query.body, signal));
    };
    const local = await search(regions, nicheResultLimit);
    if (!regions.length || local.data.results.length === nicheResultLimit) return local;
    const broad = await search([], nicheResultLimit - local.data.results.length);
    const matches = videosInRegions([...local.data.results, ...broad.data.results], regions);
    const unique = [...new Map(matches.map((clip) => [clip.id, clip])).values()];
    return { ...local, data: { ...local.data, results: unique } };
  }
  let assetId: string | undefined;
  return retryOriane(async (signal) => {
    if (!assetId) {
      const asset = await post<{ data: { id: string } }>(
        "assets",
        productImageUrl
          ? { type: "url", url: productImageUrl }
          : { type: "text", text: plan.visualDescription }, signal,
      );
      assetId = asset.data.id;
    }
    const query = buildSearch(plan, assetId);
    return post<OrianeSearchResponse>(query.path, query.body, signal);
  });
}
