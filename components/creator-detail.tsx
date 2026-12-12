import { ArrowLeft, ArrowRight, Mail, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { RankedAccount, SearchInput } from "../lib/shortlist-client";
import { CreatorCard } from "./creator-card";
import { OutreachComposer } from "./outreach-composer";

export function CreatorDetail({ creator, rank, brief, initialOutreach, onClose }: {
  creator: RankedAccount | undefined; rank: number; brief: SearchInput; initialOutreach: boolean; onClose: () => void;
}) {
  const [outreach, setOutreach] = useState(initialOutreach);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.closest("dialog")?.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus();
  }, [outreach]);

  return (
    <>
      <header className="drawer-top">
        <button type="button" className="quiet-button" onClick={outreach ? () => setOutreach(false) : onClose}>
          <ArrowLeft size={16} aria-hidden="true" /> {outreach ? "Back to match" : "Back to shortlist"}
        </button>
        <button type="button" className="quiet-button drawer-close" aria-label="Close creator match" onClick={onClose}><X size={20} aria-hidden="true" /></button>
      </header>
      <div className="drawer-content">
        <span className="eyebrow"><span className="number">{outreach ? "04" : "03"}</span> {outreach ? "The introduction" : "The creator match"}</span>
        <h2 className="drawer-title" ref={heading} tabIndex={-1}>{outreach ? "Your first move"
          : creator?.matchType === "partial" ? "Meet your partial twin." : "Meet your content twin."}</h2>
        {!creator ? (
          <div className="message" role="alert">
            <h3>This match isn’t available</h3><p>Go back to the shortlist and choose a creator from your current results.</p>
            <button type="button" className="primary-button" onClick={onClose}>Back to shortlist</button>
          </div>
        ) : outreach ? <OutreachComposer creator={creator} brief={brief} /> : (
          <>
            <div className="drawer-brief"><span className="eyebrow">Your brief</span><p>{brief.storyline}</p></div>
            <CreatorCard creator={creator} rank={rank} expanded detailAction={
              <div className="detail-next">
                <p><Mail size={17} aria-hidden="true" /> Like what you see? Start with a clip you genuinely liked.</p>
                <button type="button" className="primary-button" onClick={() => setOutreach(true)}>
                  Draft an introduction <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            } />
          </>
        )}
      </div>
    </>
  );
}
