"use client";

/** Landing page visuals: what each agent does, and which repair each failure leads to. */

import { useEffect, useState } from "react";
import {
  ArrowRight, Braces, Bug, Check, Clock, CloudOff, Code2, FileQuestion, FileText,
  Hand, MessageSquareWarning, Repeat, RotateCw, Search, Shuffle, Zap,
} from "lucide-react";
import { SCENARIOS } from "./scenarios";

const TOOLS = [["Generate", Code2], ["Analyze", Search], ["Debug", Bug], ["Document", FileText]] as const;

export function AgentTrio() {
  return (
    <div className="trio">
      <figure>
        <div className="trio-art trio-plan" aria-hidden>
          <span className="trio-page"><FileText size={30} /></span>
          <ArrowRight size={20} />
          <div>{[1, 2, 3].map((n) => <span key={n}>Step {n}</span>)}</div>
        </div>
        <figcaption><h3>Planner</h3>Splits the task into steps</figcaption>
      </figure>
      <ArrowRight className="trio-arrow" size={26} aria-hidden />
      <figure>
        <div className="trio-art trio-work" aria-hidden>
          {TOOLS.map(([name, Icon]) => <span key={name}><Icon size={18} />{name}</span>)}
        </div>
        <figcaption><h3>Worker</h3>Picks the right tool for each step</figcaption>
      </figure>
      <ArrowRight className="trio-arrow" size={26} aria-hidden />
      <figure>
        <div className="trio-art trio-review" aria-hidden>
          {[78, 100, 62].map((w) => (
            <span key={w}><Check size={16} strokeWidth={3} /><i style={{ width: `${w}%` }} /></span>
          ))}
        </div>
        <figcaption><h3>Reviewer</h3>Passes or rejects the work</figcaption>
      </figure>
    </div>
  );
}

const ROW = 60;
const FAULTS = SCENARIOS.slice(1);
const FAULT_ICONS = [CloudOff, FileQuestion, Braces, Zap, Clock, Repeat];
/** Each repair, with the fault rows that lead to it. */
const REPAIRS = [
  { name: "Fallback model", icon: Shuffle, rows: [0] },
  { name: "Stricter prompt", icon: MessageSquareWarning, rows: [1, 2] },
  { name: "Retry with a wait", icon: RotateCw, rows: [3, 4] },
  { name: "Stop, ask a person", icon: Hand, rows: [5] },
];
const rowY = (row: number) => ROW * row + ROW / 2;
const repairOf = (row: number) => REPAIRS.findIndex((r) => r.rows.includes(row));
const repairY = (i: number) =>
  REPAIRS[i].rows.reduce((sum, r) => sum + rowY(r), 0) / REPAIRS[i].rows.length;

export function RepairMap() {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const target = repairOf(active);

  useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setActive((active + 1) % FAULTS.length), 2200);
    return () => clearTimeout(t);
  }, [active, auto]);

  const choose = (row: number) => { setAuto(false); setActive(row); };
  const path = (row: number) =>
    `M0 ${rowY(row)}C50 ${rowY(row)} 50 ${repairY(repairOf(row))} 100 ${repairY(repairOf(row))}`;

  return (
    <div className="repair-map" style={{ height: ROW * FAULTS.length }} data-stop={target === 3}>
      <div>
        {FAULTS.map((f, row) => {
          const Icon = FAULT_ICONS[row];
          return (
            <button
              key={f.key}
              style={{ top: rowY(row) }}
              aria-pressed={row === active}
              aria-label={`${f.breaks}. Repair: ${f.fix}`}
              onPointerEnter={() => choose(row)}
              onFocus={() => choose(row)}
              onClick={() => choose(row)}
            >
              <Icon size={20} />{f.label}
            </button>
          );
        })}
      </div>
      <svg viewBox={`0 0 100 ${ROW * FAULTS.length}`} preserveAspectRatio="none" aria-hidden>
        {FAULTS.map((f, row) => <path key={f.key} d={path(row)} />)}
        <path key={active} className="repair-live" d={path(active)} />
      </svg>
      <div>
        {REPAIRS.map(({ name, icon: Icon }, i) => (
          <span key={name} style={{ top: repairY(i) }} data-on={i === target}>
            <Icon key={i === target ? active : "off"} size={20} />{name}
          </span>
        ))}
      </div>
    </div>
  );
}
