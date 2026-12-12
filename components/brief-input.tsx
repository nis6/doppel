import { ArrowRight, ScanLine, Sparkles } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import type { SearchInput } from "../lib/shortlist-client";
import { briefNudge, type BriefNudge, type BriefQuestion } from "../lib/engine/brief-context";
import { VisualDrop, type VisualAttachment } from "./visual-drop";
import { Mascot } from "./mascot";

export function BriefInput({ demoStoryline, initial, isLoading, hasSearched, onSubmit, files, onFiles, locationFilter }: {
  demoStoryline: string;
  initial: SearchInput;
  isLoading: boolean;
  hasSearched: boolean;
  onSubmit: (input: SearchInput) => void;
  files: VisualAttachment[];
  onFiles: (files: VisualAttachment[]) => void;
  locationFilter?: ReactNode;
}) {
  const [storyline, setStoryline] = useState(initial.storyline);
  const [notes, setNotes] = useState(initial.visualNotes ?? []);
  const [answers, setAnswers] = useState<Partial<Record<BriefQuestion["field"], string>>>({});
  const [nudge, setNudge] = useState<BriefNudge | null>(null);
  const questions = nudge?.questions ?? [];
  const [checking, setChecking] = useState(false);
  const [needsBrief, setNeedsBrief] = useState(false);
  const [example, setExample] = useState(initial.storyline === demoStoryline);
  const [visualBusy, setVisualBusy] = useState(false);
  const [context, setContext] = useState(initial.answers ?? []);
  const [showNudge, setShowNudge] = useState(false);

  function run(includeAnswers: boolean) {
    const reply = questions.flatMap(({ field }) => answers[field]?.trim() ? [`${field}: ${answers[field]?.trim()}`] : []);
    setShowNudge(false);
    if (!includeAnswers) { setNudge(null); setAnswers({}); }
    onSubmit({ storyline: storyline.trim(),
      ...(notes.length ? { visualNotes: notes } : {}), ...(includeAnswers && reply.length ? { answers: reply }
        : context.length && !questions.length ? { answers: context } : {}) });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading || checking || visualBusy) return;
    if (storyline.trim().length < 3) {
      setNeedsBrief(true);
      event.currentTarget.querySelector("textarea")?.focus();
      return;
    }
    const defaults = briefNudge(storyline, notes);
    if (questions.length || !defaults.questions.length || (example && !files.length && !notes.length) || context.length) { run(true); return; }
    setChecking(true);
    try {
      const response = await fetch("/api/brief-follow-up", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storyline: storyline.trim(), visualNotes: notes }) });
      if (!response.ok) throw new Error();
      const result = await response.json() as BriefNudge;
      if (result.questions.length) { setNudge(result); setShowNudge(true); }
      else run(true);
    } catch { setNudge(defaults); setShowNudge(true); }
    finally { setChecking(false); }
  }

  return (
    <form className="brief" id="brief" onSubmit={submit} noValidate>
      {hasSearched && <p className="brief-hint last-search">Last search just now</p>}
      <div className="brief-heading">
        <label htmlFor="storyline">What are you putting out into the world?</label>
        <button type="button" className="quiet-button" disabled={isLoading || checking || visualBusy}
          onClick={() => { setStoryline(demoStoryline); setExample(true); setNeedsBrief(false);
            setNudge(null); setAnswers({}); setContext([]); }}>
          <Sparkles size={15} aria-hidden="true" /> Use example brief
        </button>
      </div>
      <div className="writing-area">
        <textarea id="storyline" name="storyline" rows={3} required minLength={3} maxLength={2000}
          value={storyline} onChange={(event) => { setStoryline(event.target.value); setExample(false);
            if (event.target.value.trim().length >= 3) setNeedsBrief(false);
            setNudge(null); setAnswers({}); setContext([]); }}
          placeholder="e.g. A spicy date snack launching in Dubai for Gen Z gym-goers. Bold, funny, a little chaotic."
          aria-describedby={needsBrief ? "brief-validation brief-hint" : "brief-hint"} aria-invalid={needsBrief || undefined}
          disabled={isLoading || checking} />
        <span className="counter" aria-hidden="true">{storyline.length.toLocaleString()} / 2,000</span>
      </div>
      {needsBrief && <p className="brief-hint" id="brief-validation" role="alert">Give me a line or two first ✍️</p>}
      <p className="brief-hint" id="brief-hint">What you&apos;re launching, who it&apos;s for, and the videos you&apos;d love to see.</p>
      <VisualDrop files={files} onFiles={onFiles} notes={notes} onNotes={(next) => {
        setNotes(next); setNudge(null); setAnswers({}); setContext([]);
      }} onBusy={setVisualBusy} disabled={checking || isLoading} />
      {locationFilter && <div className="brief-location">{locationFilter}</div>}
      {showNudge && questions.length > 0 && <section className="brief-nudge" aria-label="Doppel’s follow-up">
        <div className="nudge-intro"><Mascot pose="face" /><strong>{nudge?.reaction}</strong></div>
        {questions.map(({ field, question, options }) => <div key={field} className="nudge-question">
          <label htmlFor={`nudge-${field}`}>{question}</label>
          <input id={`nudge-${field}`} value={answers[field] ?? ""} maxLength={260} placeholder="Add your take…"
            onChange={(event) => setAnswers({ ...answers, [field]: event.target.value })} />
          <div className="visual-replies">{options.map((option) => <button type="button" className="quiet-button platform"
            key={option} onClick={() => setAnswers({ ...answers, [field]: option })}>{option}</button>)}</div>
        </div>)}
        <button type="button" className="quiet-button" disabled={visualBusy} onClick={() => run(false)}>Skip, just search</button>
      </section>}
      <div className="brief-actions">
        {checking && <span className="brief-hint" role="status">Reading your vibe…</span>}
        <button className="primary-button" type="submit" disabled={isLoading || checking || visualBusy}>
          {checking ? "Checking the brief…" : isLoading ? "Finding creators…" : showNudge && questions.length ? "Search with my answers" : hasSearched ? "Search again" : "Find my content twins"} <ArrowRight size={17} aria-hidden="true" />
        </button>
        <p className="scout-footnote"><ScanLine size={15} aria-hidden="true" /> I look at what&apos;s on screen, what&apos;s said, and what&apos;s in the caption.</p>
        <p className="scout-credit">Creator and video data from Oriane</p>
      </div>
    </form>
  );
}
