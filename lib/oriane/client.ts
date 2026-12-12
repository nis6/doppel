import "server-only";
import type { OrianeSearchResponse, SearchPlan } from "./types.ts";
import { buildNicheSearch, buildSearch } from "./query.ts";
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
export async function retrieve(plan: SearchPlan, productImageUrl?: string) {
  if (plan.niche) {
    const query = buildNicheSearch(plan.niche, plan.followerRange);
    return retryOriane((signal) => post<OrianeSearchResponse>(query.path, query.body, signal));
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
