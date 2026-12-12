import { useId } from "react";

const bulbs = [
  { x: 50, y: 124, color: "#e8b4ce", angle: -23 },
  { x: 122, y: 61, color: "#edc879", angle: -12 },
  { x: 332, y: 43, color: "#d2b8f2", angle: 13 },
  { x: 411, y: 116, color: "#a9d7cc", angle: 23 },
  { x: 398, y: 269, color: "#edc879", angle: 24 },
  { x: 74, y: 290, color: "#d2b8f2", angle: -18 },
];

const cards = [
  { color: "#e9ddff", ink: "#7656b5", art: "M8 23q13-27 23-10t20 2v14H8Z" },
  { color: "#f3d5e4", ink: "#b76898", art: "M29 26C4 12 22 2 29 12c8-10 25 0 0 14Z" },
  { color: "#d3eadd", ink: "#61a687", art: "M29 27Q10 23 14 9q11 0 15 12Q34 6 46 8q3 12-17 19Z" },
];

export function ScrollingIllustration() {
  const id = useId();
  const circle = `${id}-circle`;
  const screen = `${id}-screen`;
  return <svg className="scrolling-art" viewBox="0 0 460 380" role="img"
    aria-label="Doppel, with violet googly eyes, scrolls a phone beneath a constellation of colored light bulbs.">
    <defs>
      <clipPath id={circle}><circle cx="230" cy="191" r="145" /></clipPath>
      <clipPath id={screen}><rect x="127" y="171" width="57" height="91" rx="8" /></clipPath>
    </defs>

    <circle cx="230" cy="191" r="145" fill="#fdfaf4" stroke="#c4b0e1" strokeWidth="1.6" />
    <path d="M50 124 122 61 209 95 332 43 411 116 381 190 398 269 304 313M74 290l36-84-60-82"
      fill="none" stroke="#9c7dc9" strokeWidth="1.35" strokeDasharray="2 5" strokeLinecap="round" />

    <g clipPath={`url(#${circle})`}>
      <path d="M76 307q98-36 164-13 81 26 143-7v70H76Z" fill="#eee5f8" />
      <path d="M229 46v38" stroke="#9c7dc9" strokeWidth="1.5" />
      <g transform="translate(229 94)">
        <circle r="24" fill="#f8e6ae" className="scrolling-lamp-halo" />
        <path d="M-8-11h16v6c11 6 9 22-3 26-10 4-21-3-21-13 0-6 3-10 8-13Z" fill="#f4d787" stroke="#624291" strokeWidth="1.8" />
        <path d="M-8-8H8m-8 23-5-9 5 2 5-2-5 9" fill="none" stroke="#8f633e" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      <g stroke="#51327a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M272 118c-1-22 18-32 33-22 14 8 10 28-2 37Z" fill="#4c2c72" />
        <path d="M286 116c1-10 8-16 15-15" fill="none" stroke="#9a75bf" strokeWidth="1.5" />
        <path d="M221 174c-5-18 2-41 17-53 15-12 36-13 52-5 14 7 24 19 26 35 3 23-9 40-26 51l-47-4Z" fill="#4c2c72" />
        <path d="M254 203c-24 6-35 20-44 47l-15 90h132l-9-82c-3-26-17-47-46-54Z" fill="#a38bdd" />
        <path d="M217 282q43 18 104-1m-108 17q55 16 110-3m-113 17q56 16 115-2" stroke="#cdb9ef" strokeWidth="4" fill="none" />
        <path d="m253 184-1 24-7 4c8 17 28 20 41 4l-10-7 1-23Z" fill="#e6c580" />
        <path d="M228 162c2-17 14-30 27-34 13 12 26 16 40 18l4 17c9-7 20-1 17 9-2 8-9 12-17 11-7 17-23 26-41 24-19-2-32-17-33-36Z" fill="#e6c580" />
        <path d="M248 132c-6 8-16 11-21 25-4-8 0-21 6-29 7-9 18-14 28-14" fill="#4c2c72" />
        <path d="M302 176q3-6 8-5m-56 21q7 5 14-2" fill="none" />
        <path d="M240 182h3m34 2h3" stroke="#c4896f" strokeWidth="2.4" />
        <g className="scrolling-eyes">
          <path d="M226 158c4-10 20-11 27-2l3 5c4-9 10-13 19-12 10 1 16 9 15 18-1 8-8 14-17 14h-27c-13 0-23-6-22-15Z" fill="#fffaf2" />
          <circle cx="240" cy="165" r="10" fill="var(--doppel-primary)" strokeWidth="1.6" />
          <circle cx="273" cy="166" r="10" fill="var(--doppel-primary)" strokeWidth="1.6" />
          <circle cx="236.5" cy="167" r="3.3" fill="#fffaf2" stroke="none" />
          <circle cx="269.5" cy="168" r="3.3" fill="#fffaf2" stroke="none" />
        </g>

        <path d="M220 237q-10 21-27 34c-12 9-28 7-41-3l-17-15 12-13 17 11q12 7 19-1l19-23Z" fill="#e6c580" />
        <path d="M214 219q-9 4-17 12l15 19 20-15" fill="#b29be7" />

        <g transform="rotate(-12 155 216)">
          <rect x="121" y="165" width="69" height="104" rx="13" fill="#604093" />
          <rect x="127" y="171" width="57" height="91" rx="8" fill="#fffaf2" stroke="none" />
          <g clipPath={`url(#${screen})`} stroke="none">
            <g className="scrolling-feed">
              {[...cards, ...cards].map(({ color, ink, art }, index) => <g key={index} transform={`translate(130 ${177 + index * 38})`}>
                <rect width="51" height="33" rx="5" fill={color} />
                <path d={art} transform="translate(1 1) scale(.85 .71)" fill={ink} />
                <rect x="7" y="25" width="20" height="2.5" rx="1.25" fill={ink} />
                <circle cx="43" cy="26" r="2.5" fill="#fffaf2" />
              </g>)}
            </g>
          </g>
          <path d="M149 169h13m-14 96h16" fill="none" stroke="#e9ddff" strokeWidth="2" />
        </g>

        <path d="M126 232c-7 0-9 7-6 16 2 8 10 13 18 9l7-6c3-3 0-8-4-6l-6 2c2-6 1-10-2-11-3-1-5 2-5 5Z" fill="#e6c580" />
        <path d="M292 235c7 4 10 14 5 21l-28 30c-6 6-14 6-21 1l-47-42-17-3c-8-1-10-7-5-9l10 1-13-8c-4-4 1-8 6-5l19 10 54 32 24-28Z" fill="#e6c580" />
        <path d="M285 218c12 1 20 9 22 21l-12 19-23-16Z" fill="#b29be7" />
      </g>
    </g>

    <g stroke="#527d68" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M103 335q37-16 53-48m-41 43q-19-15-31-38m272 38q24-23 26-52m-21 48q28-4 44-25" fill="none" />
      <path d="M122 326q-29 0-42-19 27-3 42 19Z" fill="#a7c9a5" />
      <path d="M136 316q-6-23 13-37 7 24-13 37Z" fill="#a9d7cc" />
      <path d="M103 314q-22-5-25-29 20 6 25 29Z" fill="#d0df9d" />
      <path d="M371 315q-16-11-12-31 17 7 12 31Z" fill="#a9d7cc" />
      <path d="M380 304q-4-22 15-29 2 20-15 29Z" fill="#a7c9a5" />
      <path d="M382 318q6-21 27-22-5 19-27 22Z" fill="#d0df9d" />
    </g>
    <path d="M103 337h254" stroke="#b59ace" strokeWidth="1.4" strokeLinecap="round" />

    {bulbs.map(({ x, y, color, angle }, index) => <g key={x} transform={`translate(${x} ${y}) rotate(${angle})`} style={{ animationDelay: `${index * -0.62}s` }}>
      <circle r="15" fill={color} className="scrolling-bulb-glow" style={{ animationDelay: "inherit" }} />
      <path d="M-4 6C-13 0-7-11 0-10 8-10 12 0 4 6v3h-8Z" fill={color} stroke="#624291" strokeWidth="1.45" />
      <path d="M-4 8h8m-3 3h3m-8-13 2 3 2-3" fill="none" stroke="#624291" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </g>)}
  </svg>;
}
