import type { OrianeContent } from "../oriane/types.ts";

export function videosInRegions<T extends Pick<OrianeContent, "locationCountryCode">>(videos: T[], regions: string[]) {
  if (!regions.length) return videos;
  const allowed = new Set(regions);
  return videos.filter(({ locationCountryCode }) =>
    locationCountryCode !== null && allowed.has(locationCountryCode.toUpperCase()));
}
