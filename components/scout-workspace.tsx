"use client";

import { ArrowUpRight, Smartphone } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { searchShortlist, ShortlistApiError, type RankedSearch, type SearchInput } from "../lib/shortlist-client";
import { BriefInput } from "./brief-input";
import { CreatorCard } from "./creator-card";
import { DoppelLockup, Mascot } from "./mascot";
import type { VisualAttachment } from "./visual-drop";
import { CampaignPackPanel } from "./campaign-pack";
import { ScoutLoading, ShortlistSkeleton } from "./scout-loading";
import { RegionFilter } from "./region-filter";

type View = { state: "brief" } | { state: "loading" } | { state: "error"; message: string; feedFailure: boolean } | { state: "results"; result: RankedSearch };
const CreatorDetail = dynamic(() => import("./creator-detail").then((module) => module.CreatorDetail), {
  loading: () => <div className="loading" role="status">Opening creator details…</div>,
});

export function ScoutWorkspace({ demoStoryline, countries, savedSearchExamples, savedPreview }: {
  demoStoryline: string; countries: { code: string; name: string }[];
  savedSearchExamples: { label: string; storyline: string }[];
  savedPreview: boolean;
}) {
  const [view, setView] = useState<View>({ state: "brief" });
  const [input, setInput] = useState<SearchInput>({ storyline: "" });
  const [files, setFiles] = useState<VisualAttachment[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [briefVersion, setBriefVersion] = useState(0);
  const [regions, setRegions] = useState<string[]>([]);
  const active = useRef<AbortController | null>(null);
  const announceSearch = useRef(true);
  const heading = useRef<HTMLHeadingElement | null>(null);
  const shortlist = useRef<HTMLElement | null>(null);
  const drawer = useRef<HTMLDialogElement | null>(null);
  const [selection, setSelection] = useState<{ id: string; outreach: boolean } | null>(null);
  const creators = view.state === "results" ? view.result.creators : [];
  const creatorIndex = creators.findIndex(({ id }) => id === selection?.id);

  function openCreator(id: string, outreach = false) {
    setSelection({ id, outreach });
    drawer.current?.showModal();
  }

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (view.state !== "brief" && announceSearch.current) heading.current?.focus({ preventScroll: true });
  }, [view.state]);

  async function find(input: SearchInput, moveToShortlist = true) {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    announceSearch.current = moveToShortlist;
    setInput(input);
    setRegions(input.regions ?? []);
    setView({ state: "loading" });
    if (moveToShortlist) {
      if (window.matchMedia("(max-width: 1023px)").matches) shortlist.current?.scrollIntoView({ behavior: "instant" });
      else shortlist.current?.scrollTo({ top: 0, behavior: "instant" });
    }
    try {
      const result = await searchShortlist(input, controller.signal);
      if (!controller.signal.aborted) {
        setHasSearched(true);
        setView({ state: "results", result });
      }
    } catch (error) {
      if (!controller.signal.aborted) setView({
        state: "error",
        feedFailure: error instanceof ShortlistApiError && error.status === 502,
        message: error instanceof ShortlistApiError ? error.message : "We couldn’t reach the search. Check your connection, then try again.",
      });
    }
  }

  function edit() {
    document.getElementById("storyline")?.focus();
  }

  function replaceBrief(next: SearchInput) {
    setBriefVersion((version) => version + 1);
    void find(next);
  }

  return (
    <>
      <header className="topbar scout-topbar">
        <div className="shell topbar-inner">
          <Link href="/" className="wordmark" aria-label="Doppel home"><DoppelLockup /></Link>
        </div>
      </header>
      <main className="scout-workspace">
        <section className="scout-brief-panel" aria-labelledby="scout-heading">
          <p className="scout-section-label">01 — The brief</p>
          <div className="scout-brief-heading"><h1 id="scout-heading">Let&apos;s talk launch.</h1><Mascot pose="idle" expression="blink" /></div>
          <BriefInput key={briefVersion} demoStoryline={demoStoryline} initial={input} isLoading={view.state === "loading"}
            hasSearched={hasSearched || view.state === "error"}
            onSubmit={(next) => find({ ...next, regions })} files={files} onFiles={setFiles}
            locationFilter={countries.length > 0 && <RegionFilter countries={countries} regions={regions}
              onApply={(selected) => {
                if (view.state !== "brief") void find({ ...input, regions: selected }, false);
                else setRegions(selected);
              }} />} />
        </section>
        <section className="scout-shortlist" ref={shortlist} aria-labelledby="shortlist-heading">
          <div className="shortlist-heading">
            <div>
              <h2 className="scout-section-label" id="shortlist-heading" tabIndex={-1} ref={heading}>02 — The shortlist</h2>
              {creators.length > 0 && <h2 className="shortlist-title">Found your twins 👀</h2>}
            </div>
            {view.state === "results" && <div className="shortlist-count">
              <h3>{creators.length > 0 && creators.every((creator) => creator.matchType === "partial")
                ? `${creators.length} partial ${creators.length === 1 ? "twin" : "twins"} found`
                : `${creators.length} ${creators.length === 1 ? "creator" : "creators"} found`}</h3>
              <span className="eyebrow"><span className="signal-dot" /> {view.result.source === "fixture"
                ? view.result.fixtureLabel ? `Saved data · ${view.result.fixtureLabel}` : "Saved data"
                : view.result.asOf ? "Live Oriane results" : "Brief suggestions"}</span>
            </div>}
          </div>
            {view.state === "brief" && <div className="shortlist-welcome">
              <div className="scout-phone"><Mascot pose="idle" /><Smartphone size={37} aria-hidden="true" /><span aria-hidden="true" /></div>
              <p className="home-bubble">Drop the brief. I&apos;ll do the scrolling.</p>
              {savedPreview && <p className="brief-hint">This preview runs on saved searches to save credits.</p>}
              <ShortlistSkeleton rows={3} />
            </div>}
            {view.state === "loading" && <><ScoutLoading /><ShortlistSkeleton rows={5} shimmer /></>}
            {view.state === "error" && (
              <div className="message scout-message" role="alert">
                <Mascot pose="idle" expression="swirl" /><h2>Something broke on my end, not yours.</h2>
                <p>{view.feedFailure ? "The feed glitched. " : ""}{view.message}</p>
                <button className="primary-button" type="button" onClick={() => find(input)}>Try again</button>
              </div>
            )}
            {view.state === "results" && (
              view.result.creators.length ? (
                <>
                  {view.result.notice === "fixture-live-fallback" && <p className="fallback">Something broke on my end, not yours. Showing saved results.</p>}
                  {view.result.creators.some((creator) => creator.matchType !== "partial" && creator.proofVideos.length > 0)
                    && <CampaignPackPanel brief={input} />}
                  <ol className="creator-list">
                    {creators.map((creator, index) => <li key={creator.id} style={{ "--row-delay": `${Math.min(index, 8) * 60}ms` } as CSSProperties}>
                      <CreatorCard creator={creator} rank={index + 1}
                        detailAction={<>
                          <button className="quiet-button" type="button" onClick={() => openCreator(creator.id)}>View clips <ArrowUpRight size={15} aria-hidden="true" /></button>
                          <button className="quiet-button" type="button" onClick={() => openCreator(creator.id, true)}>Draft DM</button>
                        </>} />
                    </li>)}
                  </ol>
                </>
              ) : (
                <div className="message scout-message" role="status">
                  <Mascot pose="idle" expression="shrug" /><h2>{input.regions?.length && view.result.notice !== "fixture-no-match"
                    ? "No twins in those locations yet" : "Nothing matched that one. Try a broader brief?"}</h2>
                  {view.result.notice === "fixture-no-match" && <p><strong>This preview runs on saved searches to save credits</strong></p>}
                  <p>{view.result.notice === "fixture-no-match"
                    ? "I don’t have a saved search for this brief yet. Pick one below and I’ll pull up real clips."
                    : view.result.notice === "fixture-region-empty"
                      ? "The selected regions filtered out all the saved clips. Search Anywhere to see the full replay, including clips without saved locations."
                    : input.regions?.length ? "Try another country or switch to Anywhere to include clips without a location tag."
                      : "Try giving us a little more detail about what you’re launching or the videos you’re looking for."}</p>
                  {view.result.suggestedAngles.length > 0 && <div className="identity-meta" aria-label="Suggested search angles">
                    {view.result.suggestedAngles.map((angle) => <button className="quiet-button platform" key={angle}
                      type="button" onClick={() => replaceBrief({ ...input, storyline: angle, answers: undefined })}>{angle}</button>)}
                  </div>}
                  {view.result.notice === "fixture-no-match" ? (
                    <div className="identity-meta" role="group" aria-label="Saved search examples">
                      {savedSearchExamples.map(({ label, storyline }) => <button className="quiet-button platform"
                        type="button" key={storyline} onClick={() => { setFiles([]); replaceBrief({ storyline }); }}>{label}</button>)}
                    </div>
                  ) : input.regions?.length ? (
                    <button className="primary-button" type="button" onClick={() => find({ ...input, regions: [] })}>Search Anywhere</button>
                  ) : null}
                  <button className="quiet-button" type="button" onClick={edit}>Edit my brief</button>
                </div>
              )
            )}
        </section>
      </main>
      <dialog className="creator-drawer scout-drawer" aria-label="Creator match" ref={drawer} onClose={() => setSelection(null)}>
        {selection && <CreatorDetail key={selection.id} creator={creators[creatorIndex]} initialOutreach={selection.outreach}
          rank={creatorIndex + 1} brief={input} onClose={() => drawer.current?.close()} />}
      </dialog>
    </>
  );
}
