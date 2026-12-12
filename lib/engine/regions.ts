import type { OrianeContent } from "../oriane/types.ts";
import type { RankedAccount } from "./types.ts";

type Located = Pick<OrianeContent, "locationCountryCode">;

// Region is a soft signal: most clips carry no location tag, so an unknown
// location is kept. Only clips tagged with a different country are dropped.
export function videosInRegions<T extends Located>(videos: T[], regions: string[]) {
  if (!regions.length) return videos;
  const allowed = new Set(regions.map((code) => code.toUpperCase()));
  return videos.filter(({ locationCountryCode }) =>
    locationCountryCode === null || allowed.has(locationCountryCode.toUpperCase()));
}

const placeNames: Record<string, string[]> = {
  AE: ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "🇦🇪"],
  SA: ["Saudi", "Riyadh", "Jeddah", "KSA", "🇸🇦"],
  QA: ["Doha", "🇶🇦"],
  KW: ["🇰🇼"],
  BH: ["Manama", "🇧🇭"],
  OM: ["Muscat", "🇴🇲"],
  GB: ["London", "UK", "🇬🇧"],
  US: ["USA", "New York", "Los Angeles", "🇺🇸"],
  IN: ["Mumbai", "Delhi", "Bangalore", "🇮🇳"],
};

const countryNames = new Intl.DisplayNames("en", { type: "region", fallback: "none" });
const nameOf = (code: string) => code === "AE" ? "UAE" : countryNames.of(code) ?? code;
const words = (value: string) => value.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(" ") ?? "";
const tagOf = (value: string) => words(value).replaceAll(" ", "");

function locations(regions: string[]) {
  return regions.flatMap((code) => [nameOf(code), countryNames.of(code) ?? "", ...(placeNames[code] ?? [])]).filter(Boolean);
}

function tags(regions: string[]) {
  return regions.includes("AE") ? { dubaiinfluencer: "Dubai", mydubai: "Dubai" } : {};
}

export function regionSearchTerms(regions: string[]) {
  const terms = locations(regions);
  return {
    terms: [...new Set(terms.filter(words))],
    hashtags: [...new Set([...terms.map(tagOf).filter(Boolean), ...Object.keys(tags(regions))])],
  };
}

export function prioritizeRegions(accounts: RankedAccount[]) {
  const priority = { posted: 2, mention: 1, unknown: 0 };
  if (!accounts.some(({ regionEvidence }) => regionEvidence)) return accounts;
  return accounts.toSorted((a, b) => priority[b.regionEvidence?.kind ?? "unknown"] - priority[a.regionEvidence?.kind ?? "unknown"]);
}

export function addRegionEvidence(accounts: RankedAccount[], videos: OrianeContent[], regions: string[]) {
  if (!regions.length) return accounts;
  const names = locations(regions);
  const byHashtag = new Map(names.filter(words).map((name) => [tagOf(name), name]));
  for (const [tag, name] of Object.entries(tags(regions))) if (name) byHashtag.set(tag, name);
  const byId = new Map(videos.map((video) => [video.id, video]));
  return prioritizeRegions(accounts.map((account): RankedAccount => {
    const proof = account.proofVideos.flatMap(({ id }) => byId.get(id) ?? []);
    const country = proof.find(({ locationCountryCode }) => regions.includes(locationCountryCode?.toUpperCase() ?? ""))?.locationCountryCode;
    if (country) return { ...account, regionEvidence: { kind: "posted", label: `Posted in ${nameOf(country.toUpperCase())}` } };
    const fields = [account.bio, ...account.proofVideos.flatMap((video) => [video.title, video.caption, video.transcript]),
      ...proof.flatMap((video) => [video.profileBio, ...video.media.map((item) => item.transcript)])].filter((text) => text != null);
    const mention = names.find((name) => {
      const phrase = words(name);
      return fields.some((text) => phrase ? ` ${words(text)} `.includes(` ${phrase} `) : text.includes(name));
    }) ?? account.proofVideos.flatMap((video) => video.hashtags).map((tag) => byHashtag.get(tagOf(tag))).find(Boolean);
    return { ...account, regionEvidence: mention
      ? { kind: "mention", label: `Mentions ${mention}` }
      : { kind: "unknown", label: "Location unknown" } };
  }));
}
