"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const lines = [
  "Drop the brief. I'll do the scrolling.",
  "Real creators. Real clips. Zero guessing.",
  "Vibes are a strategy if you can prove them.",
  "Your next collab is already posting. Let's find them 👀",
];

function motionPreference() {
  return window.matchMedia("(prefers-reduced-motion: reduce)");
}

function subscribeToMotionPreference(onChange: () => void) {
  const preference = motionPreference();
  preference.addEventListener("change", onChange);
  return () => preference.removeEventListener("change", onChange);
}

export function HeroSpeech() {
  const reduced = useSyncExternalStore(subscribeToMotionPreference, () => motionPreference().matches, () => true);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % lines.length), 4000);
    return () => window.clearInterval(timer);
  }, [reduced]);

  return <p className="home-bubble hero-bubble">
    <span key={reduced ? 0 : index}>{lines[reduced ? 0 : index]}</span>
  </p>;
}
