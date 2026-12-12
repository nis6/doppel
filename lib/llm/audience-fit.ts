import { z } from "zod";
import type { AudienceFit } from "../engine/types.ts";

export function audienceFitSchema(handles: string[]) {
  return z.strictObject({
    fits: z.array(z.strictObject({ handle: z.enum(handles), nicheFit_0_to_10: z.number(), reason: z.string() })),
  });
}

export function parseAudienceFits(value: unknown, accountIds: ReadonlyMap<string, string>): AudienceFit[] | null {
  const parsed = audienceFitSchema([...accountIds.keys()]).safeParse(value);
  if (!parsed.success || parsed.data.fits.length !== accountIds.size) return null;
  const seen = new Set<string>();
  const fits: AudienceFit[] = [];
  for (const fit of parsed.data.fits) {
    const id = accountIds.get(fit.handle);
    const reason = fit.reason.trim();
    if (!id || seen.has(fit.handle) || fit.nicheFit_0_to_10 < 0 || fit.nicheFit_0_to_10 > 10
      || !reason || reason.length > 240 || reason.split(/\s+/u).length > 20 || /\p{N}/u.test(reason)) return null;
    seen.add(fit.handle);
    fits.push({ ...fit, handle: id, reason });
  }
  return fits;
}
