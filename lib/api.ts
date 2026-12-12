import "server-only";
import { isIP } from "node:net";
import { z } from "zod";
import { runSearch, SearchUnavailable } from "./engine/pipeline.ts";

const imageUrl = z.string().max(2048).refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      && url.hostname.includes(".") && !isIP(url.hostname)
      && !/\.(?:test|local|localhost|internal)\.?$/i.test(url.hostname);
  } catch {
    return false;
  }
}, "Use a public HTTPS product image URL.");

export const searchInput = z.strictObject({
  storyline: z.string().trim().min(3).max(2000),
  productImageUrl: imageUrl.optional(),
  visualNotes: z.array(z.string().trim().min(1).max(96)).max(6).optional(),
  answers: z.array(z.string().trim().min(1).max(280)).max(3).optional(),
  regions: z.array(z.string().regex(/^[A-Z]{2}$/)).max(30).optional(),
});

export async function readBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function apiError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export function searchError(error: unknown) {
  if (error instanceof SearchUnavailable) return apiError(error.message, error.status);
  return apiError("The request could not be completed.", 500);
}

export async function rankedSearchHandler(request: Request) {
  const parsed = searchInput.safeParse(await readBody(request));
  if (!parsed.success) return apiError("Provide a storyline and, optionally, a public HTTPS product image URL.", 400);

  try {
    return Response.json(await runSearch(parsed.data));
  } catch (error) {
    return searchError(error);
  }
}
