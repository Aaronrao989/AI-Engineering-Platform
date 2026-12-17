"use client";

/** Reliability results, switchable between the user's live runs and sample data. */

import { useState } from "react";
import Link from "next/link";
import type { RecentRun, ReliabilityMetrics } from "@/lib/reliability/metrics";
import {
  SAMPLE_BREAKDOWN,
  SAMPLE_METRICS,
  SAMPLE_RUNS,
  type FailureBreakdown,
} from "./scenarios";

interface Data {
  metrics: ReliabilityMetrics;
  runs: RecentRun[];
  breakdown: FailureBreakdown[];
}

const SAMPLE: Data = {
  metrics: SAMPLE_METRICS,
  runs: SAMPLE_RUNS,
  breakdown: SAMPLE_BREAKDOWN,
};

const pct = (n: number | null) => (n === null ? "–" : `${Math.round(n * 100)}%`);
const secs = (ms: number | null) => (ms === null ? "–" : `${(ms / 1000).toFixed(1)}s`);

export function Overview({ live }: { live: Data }) {
  const hasRuns = live.metrics.totalRuns > 0;
  const [choice, setChoice] = useState<"live" | "sample" | null>(null);
  const view = choice ?? (hasRuns ? "live" : "sample");
  const { metrics: m, runs, breakdown } = view === "live" ? live : SAMPLE;
  const most = Math.max(1, ...breakdown.map((b) => b.healed + b.open));

  const kpis = [
    ["Failures detected", pct(m.failureDetectionRate), `runs with an injected fault: ${m.runsWithInjectedFaults}`],
    ["Recoveries that worked", pct(m.recoverySuccessRate), `${m.recoveriesSucceeded} of ${m.recoveryAttempts}`],
    ["Average repair time", secs(m.mttrMs), "successful repairs only"],
    ["Runs", String(m.totalRuns), `${m.escalations} stopped for a person`],
  ];

  return (
    <section>
      <div className="section-head">
        <h2>Results</h2>
        <div className="chips" role="group" aria-label="Data shown">
          <button className="chip" aria-pressed={view === "live"} onClick={() => setChoice("live")}>
            My live runs
          </button>
          <button className="chip" aria-pressed={view === "sample"} onClick={() => setChoice("sample")}>
            Sample data
          </button>
        </div>
      </div>

      {view === "sample" && (
        <div className="alert alert-info">
          Sample data, made up to show how this page looks. These are not research results.
        </div>
      )}

      {view === "live" && !hasRuns ? (
        <div className="card empty-state">
          <div className="empty-state-title">No live runs yet</div>
          <div className="empty-state-description">
            Press “Run live” above. Your results will appear here.
          </div>
        </div>
      ) : (
        <>
          <div className="kpis">
            {kpis.map(([label, value, sub]) => (
              <div key={label}>
                <div className="kpi-label">{label}</div>
                <div className="kpi-value">{value}</div>
                <div className="kpi-sub">{sub}</div>
              </div>
            ))}
          </div>

          <div className="grid-2">
            <div className="card">
              <h3 className="card-title">Runs finishing with no open failures</h3>
              <Bar label="Before repair" value={m.taskSuccessRateBefore} tone="muted" />
              <Bar label="After repair" value={m.taskSuccessRateAfter} tone="healed" />
              <p className="card-description">
                {m.failuresResolved} of {m.totalFailuresDetected} failures were repaired. Both
                bars describe the same runs.
              </p>
            </div>
            <div className="card">
              <h3 className="card-title">Failures by type</h3>
              {breakdown.length === 0 && (
                <p className="card-description">No failures in these runs.</p>
              )}
              {breakdown.map((b) => (
                <div className="bar-row" key={b.type}>
                  <span>{b.type.replaceAll("_", " ")}</span>
                  <span className="bar-track">
                    {b.healed > 0 && (
                      <i data-tone="healed" style={{ width: `${(b.healed / most) * 100}%` }} title={`${b.healed} healed`} />
                    )}
                    {b.open > 0 && (
                      <i data-tone="open" style={{ width: `${(b.open / most) * 100}%` }} title={`${b.open} not healed`} />
                    )}
                  </span>
                  <span>{b.healed}/{b.healed + b.open} healed</span>
                </div>
              ))}
              {breakdown.length > 0 && (
                <div className="legend">
                  <span><i data-tone="healed" /> Healed</span>
                  <span><i data-tone="open" /> Not healed</span>
                </div>
              )}
            </div>
          </div>

          <div className="card table-card">
            <table>
              <thead>
                <tr>
                  <th>Task</th><th>Fault</th><th>Failures healed</th><th>Time</th><th>Tokens</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {view === "live" ? (
                        <Link href={`/platform/reliability?run=${r.id}`}>{r.task}</Link>
                      ) : (
                        r.task
                      )}
                    </td>
                    <td>{r.injectedFaults ? "Injected" : "None"}</td>
                    <td>
                      {r.detected === 0 ? (
                        "No failures"
                      ) : (
                        <span className={`badge ${r.resolved === r.detected ? "badge-low" : "badge-high"}`}>
                          {r.resolved} of {r.detected}
                        </span>
                      )}
                    </td>
                    <td>{secs(r.totalLatencyMs)}</td>
                    <td>{r.totalTokens.toLocaleString("en-US")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function Bar({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="bar-row">
      <span>{label}</span>
      <span className="bar-track">
        <i data-tone={tone} style={{ width: pct(value) }} title={`${label}: ${pct(value)}`} />
      </span>
      <strong>{pct(value)}</strong>
    </div>
  );
}
