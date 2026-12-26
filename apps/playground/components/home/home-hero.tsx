"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HeroChecklist } from "./hero-checklist";

const verbs = [
  "edit",
  "fill",
  "undo",
  "paste into",
  "copy from",
  "sort",
  "filter",
  "resize",
  "reorder",
  "theme",
];

/** How long each verb stays, in milliseconds. */
const VERB_TIME = 2500;

export function HomeHero() {
  const [verb, setVerb] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setVerb((index) => (index + 1) % verbs.length), VERB_TIME);
    return () => clearInterval(timer);
  }, [paused]);

  return (
    <section
      aria-label="Gridly overview"
      className="cell-corner overflow-x-clip rounded-lg [--cell-opacity:0.16] bg-hero p-2 text-hero-foreground sm:p-3"
    >
      <div className="px-1 pt-7 pb-8 sm:px-2 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(380px,430px)] lg:items-center lg:gap-x-12 lg:pt-10 xl:gap-x-20">
        {/* On wide screens the headline is sized to its column, so the longest verb still fits beside the clipboard. */}
        <div className="min-w-0 @container">
          {/* The label keeps the heading still for screen readers; the pointer holds the verb. */}
          <h1
            aria-label={`A React grid you can ${verbs[0]}`}
            onPointerEnter={() => setPaused(true)}
            onPointerLeave={() => setPaused(false)}
            className="site-enter text-[10vw] sm:text-[clamp(3.25rem,8.6vw,7.75rem)] lg:text-[min(7.75rem,11cqi)] leading-[1.08] font-bold tracking-[-0.05em]"
          >
            <span className="block">A React grid</span>{" "}
            <span className="block whitespace-nowrap">
              you can{" "}
              <span className="headline-cell">
                <span key={verb} className="headline-cell-word">
                  {verbs[verb]}
                </span>
              </span>
            </span>
          </h1>
          <p className="site-enter site-enter-delay-1 mt-7 max-w-[46ch] text-lg text-pretty leading-normal">
            It works like a spreadsheet and checks every value before your data changes. Edits stay
            a draft until your user saves them.
          </p>
          <div className="site-enter site-enter-delay-1 mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link href="/docs" className="hero-cta">
              Get started
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="hero-cta-arrow">
                <path
                  d="M3 8h9.5M8.5 3.5 13 8l-4.5 4.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
            <Link href="/playground?rows=1000000" className="hero-cta-secondary">
              Try 1,000,000 rows
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="hero-cta-arrow">
                <path
                  d="M3 8h9.5M8.5 3.5 13 8l-4.5 4.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </div>
        </div>
        <HeroChecklist className="site-enter site-enter-delay-2 hidden lg:block" />
      </div>
    </section>
  );
}
