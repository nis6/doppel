import { Sparkles } from "lucide-react";
import { useState } from "react";
import type { CampaignPack } from "../lib/engine/campaign-pack";
import { requestCampaignPack, type SearchInput } from "../lib/shortlist-client";

export function CampaignPackPanel({ brief }: { brief: SearchInput }) {
  const [pack, setPack] = useState<CampaignPack | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function build() {
    setBusy(true);
    setError("");
    try { setPack(await requestCampaignPack(brief)); }
    catch (err) { setError(err instanceof Error ? err.message : "Couldn’t build the pack. Try again?"); }
    finally { setBusy(false); }
  }

  return <section className="campaign-pack" aria-label="Campaign pack">
    {!pack && <button className="primary-button" type="button" onClick={build} disabled={busy}>
      <Sparkles size={16} aria-hidden="true" />{busy ? "Putting ideas together…" : error ? "Try the pack again" : "Build my campaign pack"}
    </button>}
    {busy && <p role="status">Picking angles for your brief…</p>}
    {error && <p role="alert">{error}</p>}
    {pack && <>
      <span className="eyebrow">{pack.source === "fixture" ? "Saved data" : pack.source === "groq" ? "Groq-assisted ideas" : "Starter template"}</span>
      <h2>Campaign pack</h2><p>{pack.concept}</p>
      <h3>Content angles</h3>
      <ol>{pack.angles.map(({ title, direction }) => <li key={title}><strong>{title}</strong> — {direction}</li>)}</ol>
      <h3>Suggested creator mix</h3>
      <ul>{pack.creators.map(({ handle, platform, role, proofUrl }) => <li key={proofUrl}>
        <strong>{role}</strong> · @{handle} ({platform}) · <a href={proofUrl} target="_blank" rel="noreferrer">Watch proof clip</a>
      </li>)}</ul>
    </>}
  </section>;
}
