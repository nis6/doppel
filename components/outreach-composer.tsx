import { ArrowRight, ArrowUpRight, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { requestOutreach, ShortlistApiError, type OutreachDraft, type RankedAccount, type SearchInput } from "../lib/shortlist-client";
import { platforms } from "./creator-card";

const copiedMessage = "Copied. Go get 'em.";

export function OutreachComposer({ creator, brief }: { creator: RankedAccount; brief: SearchInput }) {
  const [proofId, setProofId] = useState(creator.proofVideos[0]?.id ?? "");
  const proof = creator.proofVideos.find((clip) => clip.id === proofId);
  const [result, setResult] = useState<OutreachDraft | null>(null);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const active = useRef<AbortController | null>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const citationInDraft = result ? draft.includes(result.proof.url) : false;
  useEffect(() => () => active.current?.abort(), []);

  async function generate() {
    if (!proof || loading) return;
    const controller = new AbortController();
    active.current = controller;
    setLoading(true);
    setError("");
    setCopyStatus("");
    try {
      const next = await requestOutreach({ ...brief, creatorId: creator.id, proofVideoId: proof.id }, controller.signal);
      if (controller.signal.aborted) return;
      setResult(next);
      setDraft(next.draft);
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof ShortlistApiError ? error.message : "Check your connection and try again.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  async function copy() {
    if (!citationInDraft) return;
    try {
      await navigator.clipboard.writeText(draft);
      setCopyStatus(copiedMessage);
    } catch {
      editor.current?.focus();
      editor.current?.select();
      setCopyStatus("Automatic copy isn’t available. Use your device’s copy shortcut to copy the selected text.");
    }
  }

  return (
    <div className="outreach">
      <p>Write to <strong>@{creator.handle}</strong> about the work that caught your eye. Nothing is sent from Doppel.</p>
      {!proof ? <div className="message" role="status"><h3>No clip to cite yet</h3>
        <p>A good introduction starts with real evidence. Choose a creator with a proof clip to draft a message.</p>
      </div> : (
        <>
          <div className="outreach-proof">
            <label htmlFor="outreach-proof">Which clip caught your eye?</label>
            <select id="outreach-proof" value={proofId} disabled={loading} onChange={(event) => {
              setProofId(event.target.value);
              setResult(null);
              setDraft("");
              setError("");
              setCopyStatus("");
            }}>
              {creator.proofVideos.map((clip, index) => <option key={clip.id} value={clip.id}>
                {index + 1}. {(clip.title?.trim() || clip.caption?.trim() || `${platforms[clip.platform]} clip`).slice(0, 85)}
              </option>)}
            </select>
            <a className="quiet-button" href={proof.url} target="_blank" rel="noreferrer">Watch selected clip <ArrowUpRight size={15} aria-hidden="true" /></a>
            {!result && <button type="button" className="primary-button" onClick={generate} disabled={loading}>
              {loading ? "Writing your draft…" : error ? "Try again" : "Write my draft"} <ArrowRight size={16} aria-hidden="true" />
            </button>}
          </div>
          {loading && <div className="loading" role="status">Writing a draft around that clip…</div>}
          {error && <div className="message error" role="alert"><h3>Couldn’t write the draft</h3><p>{error}</p></div>}
          {result && (
            <section className="draft-panel" aria-label="Outreach draft">
              <span className="eyebrow">{result.mode === "template" ? "Template draft" : result.mode === "fixture" ? "Saved data" : "Groq draft"}</span>
              <label htmlFor="outreach-draft">Make it sound like you</label>
              <p>{result.mode === "template" ? "There’s no tailored draft for this clip. Use this starting point and add what you liked about it." : "Read it through, then add a personal touch before sharing it."}</p>
              <textarea id="outreach-draft" ref={editor} value={draft} rows={10}
                onChange={(event) => { setDraft(event.target.value); setCopyStatus(""); }} />
              <div className="draft-actions">
                <button type="button" className="primary-button" disabled={!citationInDraft} onClick={copy}><Copy size={16} aria-hidden="true" /> {copyStatus === copiedMessage ? copiedMessage : "Copy DM"}</button>
                {!citationInDraft && <button type="button" className="quiet-button" onClick={() => {
                  setDraft(`${draft.trimEnd()}\n\nThe video that caught my eye: ${result.proof.url}`.trimStart());
                }}>Restore clip link</button>}
                <span role="status">{copyStatus || (!citationInDraft ? "Keep the clip link in your draft before copying." : "")}</span>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
