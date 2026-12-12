import type { OrianeContent } from "../oriane/types.ts";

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
  AE: ["uae", "dubai", "abu dhabi", "sharjah", "ajman", "emirates", "🇦🇪"],
  SA: ["saudi", "riyadh", "jeddah", "ksa", "🇸🇦"],
  QA: ["qatar", "doha", "🇶🇦"],
  KW: ["kuwait", "🇰🇼"],
  BH: ["bahrain", "manama", "🇧🇭"],
  OM: ["oman", "muscat", "🇴🇲"],
  GB: ["london", "uk", "united kingdom", "🇬🇧"],
  US: ["usa", "new york", "los angeles", "🇺🇸"],
  IN: ["india", "mumbai", "delhi", "bangalore", "🇮🇳"],
};

/** True when the creator is confirmed to be in one of the regions. */
export function isLocal(regions: string[], bio: string | null, videoCountries: (string | null)[]) {
  if (!regions.length) return false;
  const allowed = regions.map((code) => code.toUpperCase());
  if (videoCountries.some((code) => code && allowed.includes(code.toUpperCase()))) return true;
  const text = (bio ?? "").toLowerCase();
  return allowed.some((code) => (placeNames[code] ?? []).some((name) =>
    /^[a-z ]+$/.test(name) ? new RegExp(`\\b${name}\\b`).test(text) : text.includes(name)));
}
