import type { RankedAccount } from "./types.ts";

export interface CampaignIdeas {
  concept: string;
  angles: { title: string; direction: string }[];
}

export interface CampaignPack extends CampaignIdeas {
  source: "fixture" | "groq" | "template";
  creators: { handle: string; platform: string; role: string; proofUrl: string }[];
}

export function campaignCreators(accounts: RankedAccount[]): CampaignPack["creators"] {
  const seen = new Set<string>();
  return accounts.filter((account) => {
    const handle = account.handle.toLowerCase();
    if (account.matchType === "partial" || !account.proofVideos.length || seen.has(handle)) return false;
    seen.add(handle);
    return true;
  }).slice(0, 3).map((account, i) => ({
    handle: account.handle, platform: account.platform, proofUrl: account.proofVideos[0].url,
    role: ["Lead creator", "Second perspective", "Alternate creative"][i],
  }));
}

export const templateIdeas: CampaignIdeas = {
  concept: "Show it in a real moment. Let the creator try or use the product in their own format, then share an honest reaction.",
  angles: [
    { title: "The first impression", direction: "Open with the product in action. Keep the reveal short and the reaction unscripted." },
    { title: "One useful idea", direction: "Show a relatable way to use it. Start with a question the audience would actually ask." },
    { title: "The detail that sells it", direction: "Zoom in on one real feature, then let the creator explain what they noticed." },
  ],
};
