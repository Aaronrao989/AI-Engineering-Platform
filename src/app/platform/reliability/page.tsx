/**
 * Run explorer: every saved step of a real run, with its input, output, time and
 * tokens. Read-only view over the trace the observability layer stores.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { listRecentRuns } from "@/lib/reliability/metrics";

export const metadata: Metadata = { title: "Run Explorer" };

const words = (s: string) => s.replaceAll("_", " ");

function pretty(json: string): string {
  try {
    return JSON.stringify(JSON.parse(json), null, 2);
  } catch {
    return json;
  }
}

export default async function RunExplorerPage({
  searchParams,
}: {
  searchParams: Promise<{ run?: string | string[] }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const runs = await listRecentRuns(userId, 20);
  const { run: wanted } = await searchParams;
  const id = typeof wanted === "string" ? wanted : runs[0]?.id;
  const run = id
    ? await prisma.agentRun.findFirst({
        where: { id, userId },
        include: {
          events: { orderBy: { timestamp: "asc" } },
          failures: { orderBy: { createdAt: "asc" }, include: { recoveries: true } },
        },
      })
    : null;
  const slowest = Math.max(1, ...(run?.events.map((e) => e.latencyMs) ?? []));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Run explorer</h1>
        <p className="page-description">
          Every step the agents took, exactly as it was saved.
        </p>
      </div>

      <div className="page-content">
        {runs.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-state-title">No runs to explore yet</div>
            <div className="empty-state-description">
              Start a live run from the dashboard, then come back to see each step.
            </div>
            <Link href="/platform/dashboard" className="btn btn-primary">Go to the dashboard</Link>
          </div>
        ) : (
          <div className="explorer">
            <nav aria-label="Recent runs">
              {runs.map((r) => (
                <Link
                  key={r.id}
                  href={`/platform/reliability?run=${r.id}`}
                  aria-current={r.id === run?.id ? "page" : undefined}
                >
                  <span>{r.task}</span>
                  <small>
                    {r.detected === 0 ? "No failures" : `${r.resolved} of ${r.detected} healed`}
                    {" · "}
                    {(r.totalLatencyMs / 1000).toFixed(1)}s
                  </small>
                </Link>
              ))}
            </nav>

            {!run ? (
              <div className="card">This run was not found.</div>
            ) : (
              <div className="stack">
                {run.failures.length > 0 && (
                  <div className="card">
                    <h2 className="card-title">What failed and how it was handled</h2>
                    {run.failures.map((f) => (
                      <div key={f.id} className="failure">
                        <span className={`badge ${f.resolved ? "badge-low" : "badge-high"}`}>
                          {f.resolved ? "Healed" : "Not healed"}
                        </span>
                        <div>
                          <strong>{words(f.failureType)}</strong> in <code>{f.component}</code>
                          <p>{f.diagnosis}</p>
                          <p>
                            Repair: {words(f.suggestedStrategy)}
                            {f.recoveries[0] &&
                              `, ${f.recoveries[0].attempts} attempt${f.recoveries[0].attempts === 1 ? "" : "s"}`}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="card">
                  <h2 className="card-title">Steps</h2>
                  <p className="card-description">Open a step to see its input and output.</p>
                  {run.events.map((e) => (
                    <details key={e.id} className="trace">
                      <summary>
                        <span className="trace-dot" data-state={e.status} />
                        <span className="trace-name">
                          {e.component}
                          {e.status === "error" && " (failed)"}
                        </span>
                        <span className="bar-track" title={`${e.latencyMs} ms`}>
                          <i data-tone="time" style={{ width: `${(e.latencyMs / slowest) * 100}%` }} />
                        </span>
                        <span>{e.latencyMs} ms</span>
                        <span>{e.tokens} tokens</span>
                      </summary>
                      <h3>Input</h3>
                      <pre>{pretty(e.input)}</pre>
                      <h3>Output</h3>
                      <pre>{pretty(e.output)}</pre>
                    </details>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
