/* eslint-disable @next/next/no-img-element */
type Pose = "face" | "idle" | "typing" | "celebrate";

const views: Record<Exclude<Pose, "face">, string> = {
  idle: "63 18 174 166",
  typing: "75 42 151 138",
  celebrate: "75 40 162 140",
};

export function Mascot({ pose, className, label, expression }: {
  pose: Pose; className?: string; label?: string; expression?: "blink" | "shrug" | "swirl";
}) {
  if (pose === "face") return <img className={className} src="/brand/doppel-viewfinder-face.svg" alt="" />;
  return <svg className={className} viewBox={views[pose]} role={label ? "img" : undefined}
    aria-label={label} aria-hidden={!label || undefined} focusable="false">
    <image href="/brand/doppel-viewfinder.svg" width="300" height="210" />
    {(expression === "blink" || expression === "swirl") && <g className={expression === "blink" ? "scout-blink" : undefined}>
      {[125, 175].map((x) => <g key={x}>
        <circle cx={x} cy="91" r="20" fill="white" />
        <path transform={`translate(${x} 91)`} d={expression === "blink" ? "M-10 0q10 7 20 0"
          : "M0 0c0-6 8-5 8 1 0 9-15 11-19 1-5-13 15-20 25-10"} fill="none" stroke="var(--olive)" strokeWidth="3" strokeLinecap="round" />
      </g>)}
    </g>}
    {expression === "shrug" && <g stroke="var(--olive)" strokeWidth="2" strokeLinecap="round" fill="none">
      <path d="M84 115l-5-4m9 0-2-6m128-4 3-6m1 9 6-3" />
      <path d="M143 109q7 3 15-1" stroke="white" strokeWidth="6" />
      <path d="M143 108q7 5 15-1" />
    </g>}
    {pose === "typing" && <g stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round">
      <path d="M123 130h54l-5 25h-44z" fill="var(--doppel-sheet)" />
      <path d="M146 142h8m-29 13h50" strokeLinecap="round" />
    </g>}
  </svg>;
}

export function DoppelLockup() {
  return <><Mascot pose="face" className="wordmark-face" /><span aria-hidden="true">doppel</span></>;
}
