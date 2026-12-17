"use client";

/**
 * Interactive view of the agent workflow. Pick what should break, then watch it
 * move through the pipeline. Without `live` it only replays sample data; with
 * `live` it can also run the real pipeline and replay the real result.
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Play, Loader2 } from "lucide-react";
import { CodeBlock } from "@/components/workspace/CodeBlock";
import { SAMPLE_TASK, SCENARIOS, type RunResult } from "./scenarios";

type State = "ok" | "fail" | "healed" | "stopped" | "skip";

const STAGES = [
  ["Planner", "Agent", "Reads the task and splits it into one to three steps."],
  ["Worker", "Agent", "Carries out each step: generate, analyze, debug or document code."],
  ["Verifier", "Rules", "Checks that each answer has every field it should. Uses no AI."],
  ["Reviewer", "Agent", "Compares the work with the task and passes or rejects it."],
  ["Evaluator", "AI judge", "Scores relevance, completeness and correctness out of 10, before any repair."],
  ["Detector", "Rules", "Reads the saved trace and flags errors, loops, slow steps and low scores."],
  ["Diagnoser", "Rules", "Names the cause of each failure and picks the repair to try."],
  ["Recovery", "Repair", "Runs the failed step again with that repair: at most three tries, then it stops."],
] as const;

const words = (s: string) => s.replaceAll("_", " ");
const unique = (list: string[]) => [...new Set(list)].map(words).join(", ");

/** What happened at each stage, derived from a run result. */
function outcomes(r: RunResult): { state: State; note: string }[] {
  const failed = (prefix: string) =>
    r.failures.find((f) => f.component.startsWith(prefix));
  const n = r.failures.length;
  const healed = r.recoveries.filter((x) => x.recovered).length;
  const step = (prefix: string, ok: string, bad?: string) => {
    const f = failed(prefix);
    return f
      ? { state: "fail" as const, note: bad ?? words(f.category) }
      : { state: "ok" as const, note: ok };
  };
  return [
    step("verifier:planner", `${r.outputs.length} step${r.outputs.length === 1 ? "" : "s"} run`),
    step("worker", unique(r.outputs.map((o) => o.tool)) || "done"),
    step("verifier:worker", "structure valid"),
    step("reviewer", "passed", "rejected"),
    step("evaluator", `${r.evaluation?.overall ?? "–"}/10`, `${r.evaluation?.overall}/10`),
    { state: n ? "fail" : "ok", note: n ? `${n} found` : "none found" },
    n
      ? { state: "ok", note: unique(r.failures.map((f) => f.category)) }
      : { state: "skip", note: "not needed" },
    !r.recoveries.length
      ? { state: "skip", note: "not needed" }
      : healed === r.recoveries.length
        ? { state: "healed", note: `${healed} healed` }
        : { state: "stopped", note: `${healed} healed, ${r.recoveries.length - healed} stopped` },
  ];
}

function deliveredCode(r: RunResult) {
  for (const { result } of [...r.outputs].reverse()) {
    const code = result?.code || result?.fix?.correctedCode;
    if (code) return { code, language: result.language?.toLowerCase() ?? "text" };
  }
  return null;
}

export function Pipeline({ live = false }: { live?: boolean }) {
  const router = useRouter();
  const [scenario, setScenario] = useState(SCENARIOS[1]);
  const [task, setTask] = useState(SAMPLE_TASK);
  const [run, setRun] = useState<{ result: RunResult; live: boolean }>({
    result: SCENARIOS[1].result,
    live: false,
  });
  const [shown, setShown] = useState<number>(STAGES.length); // stages revealed so far
  const [selected, setSelected] = useState(1);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState("");

  const root = useRef<HTMLElement>(null);
  const hover = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Play the first time the pipeline scrolls into view.
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(0);
        observer.disconnect();
      },
      { threshold: 0.35 }
    );
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);

  const playing = shown < STAGES.length;
  const done = outcomes(run.result);
  const code = deliveredCode(run.result);

  // Reveal one stage at a time.
  useEffect(() => {
    if (waiting || !playing) return;
    const t = setTimeout(() => {
      setSelected(shown);
      setShown(shown + 1);
    }, 320);
    return () => clearTimeout(t);
  }, [shown, playing, waiting]);

  function replay(result: RunResult, isLive: boolean) {
    setError("");
    setRun({ result, live: isLive });
    setShown(0);
  }

  function pick(s: (typeof SCENARIOS)[number]) {
    setScenario(s);
    replay(s.result, false);
  }

  /** Pointing at a fault previews it. A finished live run is never replaced by hovering. */
  function preview(s: (typeof SCENARIOS)[number], pointer: string) {
    clearTimeout(hover.current);
    if (pointer !== "mouse" || waiting || run.live || s.key === scenario.key) return;
    hover.current = setTimeout(() => pick(s), 130);
  }

  async function runLive() {
    setError("");
    setWaiting(true);
    try {
      const res = await fetch("/api/reliability/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task,
          faults: scenario.key === "none" ? [] : [{ tool: "generate", type: scenario.key }],
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);
      replay(data, true);
      router.refresh();
    } catch (e) {
      setError((e instanceof Error && e.message) || "The run failed. Please try again.");
    } finally {
      setWaiting(false);
    }
  }

  return (
    <section ref={root} className="card pipeline" aria-label="Agent workflow">
      <div className="pipeline-top">
        <div>
          <h2 className="card-title">Choose what should break</h2>
          <div className="chips">
            {SCENARIOS.map((s) => (
              <button
                key={s.key}
                className="chip"
                aria-pressed={s.key === scenario.key}
                onPointerEnter={(e) => preview(s, e.pointerType)}
                onPointerLeave={() => clearTimeout(hover.current)}
                onClick={() => { clearTimeout(hover.current); pick(s); }}
                disabled={waiting}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <span className={`badge ${run.live ? "badge-low" : "badge-info"}`}>
          {run.live ? "Live run" : "Sample replay"}
        </span>
      </div>

      {live && (
        <div className="pipeline-live">
          <input
            className="input"
            aria-label="Task for the agents"
            value={task}
            maxLength={4000}
            onChange={(e) => setTask(e.target.value)}
            disabled={waiting}
          />
          <button className="btn btn-primary" onClick={runLive} disabled={waiting || !task.trim()}>
            {waiting ? <Loader2 size={16} className="spin" /> : <Play size={16} />}
            {waiting ? "Agents working" : "Run live"}
          </button>
        </div>
      )}
      {waiting && (
        <p className="text-sm text-secondary" role="status">
          The real agents are working on your task. This usually takes 10 to 30 seconds.
        </p>
      )}
      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <ol className="stages">
        {STAGES.map(([name, kind], i) => {
          const state = waiting ? "wait" : i < shown ? done[i].state : i === shown ? "wait" : "idle";
          return (
            <li key={name} data-on={!waiting && i < shown}>
              <button
                className="stage"
                data-state={state}
                aria-pressed={selected === i}
                onClick={() => setSelected(i)}
                onPointerEnter={() => !playing && setSelected(i)}
              >
                <span className="stage-dot" aria-hidden />
                <span className="stage-name">{name}</span>
                <span className="stage-kind">{kind}</span>
                <span className="stage-note">
                  {state === "wait" ? "working" : state === "idle" ? "" : done[i].note}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="stage-detail">
        <div>
          <h3>{STAGES[selected][0]}</h3>
          <p>{STAGES[selected][2]}</p>
          {scenario.key !== "none" && (
            <dl>
              <dt>What breaks</dt>
              <dd>{scenario.breaks}</dd>
              <dt>Repair</dt>
              <dd>{scenario.fix}</dd>
            </dl>
          )}
          {run.live && run.result.runId && !playing && !waiting && (
            <Link href={`/platform/reliability?run=${run.result.runId}`}>See every step of this run</Link>
          )}
        </div>
        {!playing && !waiting && code && (
          <div>
            <h3>Final answer</h3>
            <CodeBlock code={code.code} language={code.language} />
          </div>
        )}
      </div>
    </section>
  );
}
