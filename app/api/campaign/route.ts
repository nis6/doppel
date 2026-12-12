import { z } from "zod";
import { apiError, readBody, searchError, searchInput } from "../../../lib/api.ts";
import { runSearch } from "../../../lib/engine/pipeline.ts";
import { draftOutreach } from "../../../lib/llm/outreach.ts";
import { findSavedOutreach } from "../../../lib/oriane/fixtures.ts";
import { combineBrief } from "../../../lib/engine/brief-context.ts";

const input = searchInput.extend({
  kind: z.literal("outreach").optional(),
  creatorId: z.string().min(3).max(256),
  proofVideoId: z.string().min(1).max(256).optional(),
});

export async function POST(request: Request) {
  const parsed = input.safeParse(await readBody(request));
  if (!parsed.success) return apiError("Provide a storyline, a creator ID, and optionally a proof video ID.", 400);

  try {
    const { creatorId, proofVideoId, storyline, productImageUrl } = parsed.data;
    const { visualNotes, answers, regions } = parsed.data;
    const result = await runSearch({ storyline, productImageUrl, visualNotes, answers, regions });
    const account = result.creators.find(({ id }) => id === creatorId);
    if (!account) return apiError("That creator is not in the ranked search.", 404);
    const proof = proofVideoId
      ? account.proofVideos.find(({ id }) => id === proofVideoId)
      : account.proofVideos[0];
    if (!proof) return apiError("That proof video is not in this creator’s results.", 404);

    const savedDraft = result.source === "fixture" && !visualNotes?.length && !answers?.length && !regions?.length
      ? findSavedOutreach(storyline, productImageUrl, account.id, proof.id) : undefined;
    return Response.json(await draftOutreach(combineBrief(storyline, visualNotes, answers), account, proof, result.source === "live", savedDraft));
  } catch (error) {
    return searchError(error);
  }
}
