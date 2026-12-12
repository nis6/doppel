import { useEffect, useState } from "react";
import { Mascot } from "./mascot";

const lines = ["Scrolling so you don't have to…", "Checking the receipts…", "Ranking your twins…"];

export function ScoutLoading() {
  const [line, setLine] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setLine((current) => Math.min(current + 1, lines.length - 1)), 4000);
    return () => window.clearInterval(timer);
  }, []);

  return <div className="loading scout-typing" role="status">
    <Mascot pose="typing" className="typing-mascot" />
    <div><strong>Doppel</strong><p>{lines[line]}</p></div>
    <span className="typing-dots" aria-hidden="true"><i /><i /><i /></span>
  </div>;
}

export function ShortlistSkeleton({ rows, shimmer = false }: { rows: number; shimmer?: boolean }) {
  return <div className="shortlist-skeleton" data-shimmer={shimmer} aria-hidden="true">
    {Array.from({ length: rows }, (_, index) => <div className="shortlist-skeleton-row" key={index}>
      <i /><span><i /><i /></span><i />
    </div>)}
  </div>;
}
