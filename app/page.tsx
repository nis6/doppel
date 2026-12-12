import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { HeroSpeech } from "../components/home-motion";
import { DoppelLockup, Mascot } from "../components/mascot";

const steps = [
  ["Give me the brief", "What are you launching, who's it for, what's the vibe? Add a product photo if you've got one."],
  ["I go scrolling", "I search real videos across platforms: what's said, what's shown, what's in the caption."],
  ["Meet your twins", "A ranked shortlist with the receipts: a clear score breakdown and the actual clips behind every match."],
  ["Slide into the DMs", "I draft the first message for you, citing a real video so it doesn't read like a template."],
];

const reasons = [
  ["Receipts, not vibes", "Every match comes with real clips. If I can't show it, I won't claim it."],
  ["Scores you can read", "Style fit, relevance, performance, consistency, recency. See exactly why someone ranked."],
  ["Honest by default", "I never make up numbers. Every stat comes straight from real social data."],
];

function StartBrief() {
  return <Link className="primary-button" href="/scout">Start my brief <ArrowRight size={17} aria-hidden="true" /></Link>;
}

export default function Page() {
  return (
    <>
      <header className="topbar">
        <div className="shell topbar-inner"><div className="wordmark" role="img" aria-label="Doppel"><DoppelLockup /></div></div>
      </header>
      <main className="home">
        <div className="hero-network-crop" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/doppel-sphere.svg" alt="" draggable={false} width={1600} height={1000} />
        </div>
        <section className="shell hero">
          <div className="hero-copy">
            <p className="eyebrow hero-kicker"><span className="signal-dot" /> Your AI creator scout</p>
            <h1>Your brand has a <em>content twin</em>. I&apos;ll find it.</h1>
            <p className="hero-summary">I&apos;m Doppel. Tell me what you&apos;re launching. I&apos;ll scroll the feeds, find creators already making your kind of content, and show you the clips that prove it.</p>
            <div className="hero-cta">
              <StartBrief />
              <a className="quiet-button" href="#how-it-works">See how I work</a>
            </div>
          </div>
          <div className="hero-art">
            <Mascot pose="idle" className="hero-mascot" label="Doppel the Viewfinder, with twin lenses and a play button" />
            <HeroSpeech />
          </div>
        </section>
        <section className="home-network" aria-labelledby="network-heading">
          <div className="network-copy">
            <p className="eyebrow">Where I look</p>
            <h2 id="network-heading">The internet is one giant group chat. I read the whole thing.</h2>
            <p>Creators, videos, platforms, all tangled together. I follow the threads so you don&apos;t have to doomscroll for a living.</p>
          </div>
          <div className="shell network-walkthrough" id="how-it-works" aria-labelledby="how-heading" role="region">
            <h2 id="how-heading">From brief to &apos;that&apos;s the one.&apos;</h2>
            <div className="network-map">
              <div className="network-art">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/doppel-sphere.svg" alt="A network of creators, videos and platforms" className="network-sphere" draggable={false} />
              </div>
              <div className="network-mascot">
                <Mascot pose="idle" />
                <p className="home-bubble">I follow the threads 🧵</p>
              </div>
            </div>
            <ol className="network-steps" role="list">
              {steps.map(([title, body], index) => <li key={title}>
                <div className="network-step-avatar">
                  <span className="eyebrow number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <Mascot pose="face" />
                </div>
                <div className="home-bubble network-step-bubble"><h3>{title}</h3><p>{body}</p></div>
              </li>)}
            </ol>
          </div>
        </section>
        <section className="shell home-section home-why" aria-labelledby="why-heading">
          <h2 id="why-heading">Why Doppel</h2>
          <ul className="home-reasons">
            {reasons.map(([title, body]) => <li key={title}><h3>{title}</h3><p>{body}</p></li>)}
          </ul>
        </section>
        <section className="home-final" aria-labelledby="ready-heading">
          <div className="shell home-final-inner">
            <Mascot pose="idle" className="home-wave" />
            <div><h2 id="ready-heading">Ready to meet your content twin?</h2>
              <p>One brief. A shortlist of creators who already get it.</p></div>
            <StartBrief />
          </div>
        </section>
      </main>
      <footer className="shell page-footer">
        <div className="footer"><span>Doppel. <span>Made for brands doing it themselves.</span></span></div>
      </footer>
    </>
  );
}
