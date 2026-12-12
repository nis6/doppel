/* eslint-disable @next/next/no-img-element */
import { ImagePlus, X } from "lucide-react";
import { useRef, useState } from "react";
import { extractFrames } from "../lib/visual-frames";

export interface VisualAttachment { name: string; frames: string[]; video: boolean }

export function VisualDrop({ files, onFiles, notes, onNotes, onBusy, disabled }: {
  files: VisualAttachment[]; onFiles: (files: VisualAttachment[]) => void;
  notes: string[]; onNotes: (notes: string[]) => void; onBusy: (busy: boolean) => void; disabled: boolean;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");

  async function add(incoming: File[]) {
    if (!incoming.length || disabled || locked.current) return;
    if (files.length >= 3) { setStatus("Three is the max. Remove something to swap it."); return; }
    locked.current = true;
    setBusy(true);
    onBusy(true);
    setStatus("");
    try {
      const next = [...files];
      let issue = "";
      for (const file of incoming.slice(0, 3 - files.length)) {
        try {
          const frames = await extractFrames(file);
          if (next.reduce((sum, item) => sum + item.frames.length, 0) + frames.length > 6) {
            issue = "Keep it to six frames total. Try one fewer clip.";
          } else next.push({ name: file.name, frames, video: file.type.startsWith("video/") });
        } catch (error) { issue = error instanceof Error ? error.message : "That file couldn’t be opened."; }
      }
      if (next.length === files.length) { setStatus(issue || "No readable visuals found."); return; }
      onFiles(next);
      const response = await fetch("/api/visual-context", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ frames: next.slice(files.length).flatMap((file) => file.frames) }),
      });
      if (!response.ok) throw new Error();
      const result = await response.json() as { notes: string[] };
      if (result.notes.length) onNotes([...new Set([...notes, ...result.notes])].slice(0, 6));
      setStatus(issue || (result.notes.length ? "" : "Previews are ready. Add any visual details you want Doppel to use."));
    } catch {
      setStatus("Couldn’t read the visuals automatically. Add a cue below instead.");
    } finally {
      locked.current = false;
      setBusy(false);
      onBusy(false);
    }
  }

  return <section className="visual-intake" aria-label="Product visuals">
    <p className="visual-label">Show me the product (optional)</p>
    <div className="visual-drop" data-dragging={dragging}
      onDragOver={(event) => { event.preventDefault(); if (!disabled && !busy) setDragging(true); }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
      onDrop={(event) => { event.preventDefault(); setDragging(false); void add(Array.from(event.dataTransfer.files)); }}>
      <ImagePlus size={23} aria-hidden="true" />
      <p>Add photos or a clip up to 30s</p>
      <button className="quiet-button" type="button" disabled={disabled || busy} onClick={() => picker.current?.click()}>Choose files</button>
      <input ref={picker} type="file" hidden multiple accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime"
        onChange={(event) => { void add(Array.from(event.target.files ?? [])); event.target.value = ""; }} />
    </div>
    {files.length > 0 && <div className="visual-thumbs">
      {files.map((file, index) => <figure key={index}>
        <img src={file.frames[0]} alt={file.name} />
        {file.video && <small>{file.frames.length} frames</small>}
        <button type="button" className="quiet-button" aria-label={`Remove ${file.name}`} disabled={busy || disabled}
          onClick={() => { onFiles(files.filter((_, i) => i !== index)); onNotes([]); setStatus(""); }}><X size={15} /></button>
      </figure>)}
    </div>}
    {busy && <p className="brief-hint" aria-live="polite">Taking a quick look…</p>}
    {status && <p className="brief-hint" aria-live="polite">{status}</p>}
    {(files.length > 0 || notes.length > 0) && <div className="visual-cues">
      <span className="eyebrow">{notes.length ? "Visual cues · tap to edit" : "Add a visual cue"}</span>
      <div className="visual-replies">
        {notes.map((cue, index) => <button type="button" className="quiet-button platform" key={cue} disabled={busy || disabled}
          onClick={() => { setNote(cue); onNotes(notes.filter((_, i) => i !== index)); }}>{cue} <X size={12} aria-hidden="true" /></button>)}
      </div>
      <div className="visual-replies"><input aria-label="Visual cue" maxLength={96} value={note} disabled={busy || disabled}
        placeholder="e.g. green jar, picnic vibe" onChange={(event) => setNote(event.target.value)} />
        <button className="quiet-button" type="button" disabled={busy || disabled || !note.trim() || notes.length >= 6}
          onClick={() => { onNotes([...new Set([...notes, note.trim()])]); setNote(""); }}>Save cue</button>
      </div>
    </div>}
  </section>;
}
