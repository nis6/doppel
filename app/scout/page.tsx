import { connection } from "next/server";
import { ScoutWorkspace } from "../../components/scout-workspace";
import { demoFixture, savedSearchExamples } from "../../lib/oriane/fixtures";
import type { OrianeSearchResponse } from "../../lib/oriane/types";

export default async function ScoutPage() {
  await connection();
  const search: OrianeSearchResponse = demoFixture.search;
  const countries = [...new Map(search.data.results.flatMap(({ locationCountryCode: code, locationCountry: name }) =>
    code && name ? [[code, { code, name }] as const] : [])).values()].sort((a, b) => a.name.localeCompare(b.name));
  return <ScoutWorkspace demoStoryline={demoFixture.storyline} countries={countries} savedSearchExamples={savedSearchExamples}
    savedPreview={process.env.USE_FIXTURES === "true"} />;
}
