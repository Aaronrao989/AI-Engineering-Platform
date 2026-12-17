"use client";

/** Scroll-driven story: the picture changes as each step reaches the middle of the screen. */

import { useEffect, useRef, useState } from "react";

const SCENES = [
  ["Agents pass the task along", "The Planner splits the task and hands the first step to the Worker."],
  ["The Worker fails", "The model it needs cannot be reached, so there is no answer to pass on."],
  ["The cause is found", "The saved trace is checked against fixed rules, which name the failure and its cause."],
  ["Repaired and checked", "The step runs again on a fallback model. The new answer must pass the checks before it counts."],
];

const AGENTS = [
  { name: "Planner", x: 80 },
  { name: "Worker", x: 260 },
  { name: "Reviewer", x: 440 },
];

export function FailureStory() {
  const [scene, setScene] = useState(0);
  const steps = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setScene(Number((e.target as HTMLElement).dataset.i));
        }
      },
      { rootMargin: "-50% 0px -50% 0px" }
    );
    for (const li of steps.current!.children) observer.observe(li);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="story" data-scene={scene}>
      <svg viewBox="0 60 520 245" aria-hidden>
        <path className="story-line" d="M80 120H260" />
        <path className="story-line story-second" d="M260 120H440" />
        <path className="story-loop" d="M260 152V206" />

        {AGENTS.map((a) => (
          <g key={a.name} className={`story-agent story-${a.name.toLowerCase()}`}>
            <circle cx={a.x} cy="120" r="32" />
            <text x={a.x} y="178" dx={a.name === "Worker" ? 44 : 0}>{a.name}</text>
          </g>
        ))}
        <circle className="story-scan" cx="260" cy="120" r="46" />

        {/* The task, drawn as a page that travels between agents */}
        <g className="story-task">
          <rect x="-15" y="-19" width="30" height="38" rx="4" />
          <path className="story-text" d="M-8 -9H8M-8 -1H8M-8 7H3" />
          <path className="story-crack" d="M2 -19L-4 -7L5 2L-3 10L2 19" />
          <path className="story-tick" d="M-7 0L-2 6L8 -6" />
        </g>

        <g className="story-card">
          <rect x="130" y="206" width="260" height="92" rx="10" />
          <text x="150" y="236" className="story-small">Cause</text>
          <text x="215" y="236">Model unavailable</text>
          <g className="story-fix">
            <text x="150" y="270" className="story-small">Repair</text>
            <text x="215" y="270">Use fallback model</text>
          </g>
        </g>
      </svg>

      <ol ref={steps}>
        {SCENES.map(([title, text], i) => (
          <li key={title} data-i={i} data-on={i === scene} onPointerEnter={() => setScene(i)} onClick={() => setScene(i)}>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
