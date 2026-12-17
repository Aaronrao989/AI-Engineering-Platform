import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Bug, Code2, FileText, Search } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { computeMetrics, listRecentRuns } from "@/lib/reliability/metrics";
import { Pipeline } from "@/components/showcase/Pipeline";
import { Overview } from "@/components/showcase/Overview";
import type { FailureBreakdown } from "@/components/showcase/scenarios";

export const metadata: Metadata = { title: "Dashboard" };

const TOOLS = [
  { key: "analyze", title: "Code Analysis", text: "Quality score, bugs and improvements", icon: Search },
  { key: "generate", title: "Code Generation", text: "Working code from a description", icon: Code2 },
  { key: "debug", title: "Debugger", text: "Root cause and a corrected version", icon: Bug },
  { key: "document", title: "Documentation", text: "Docstrings, parameters and README text", icon: FileText },
];

/** Shown until the first live run. */
const GUIDE = [
  ["Choose what breaks", "Each option replays a sample straight away."],
  ["Press Run live", "Real agents do your task, with that fault injected."],
  ["Open the run", "See every step, its input and its output."],
  ["Ask the assistant", "It can explain any part of the workflow."],
];

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const [metrics, runs, failures, toolCounts] = await Promise.all([
    computeMetrics(userId),
    listRecentRuns(userId, 8),
    prisma.failureRecord.groupBy({
      by: ["failureType", "resolved"],
      where: { run: { userId } },
      _count: true,
    }),
    prisma.aIInteraction.groupBy({ by: ["tool"], where: { userId }, _count: true }),
  ]);

  const byType = new Map<string, FailureBreakdown>();
  for (const f of failures) {
    const row = byType.get(f.failureType) ?? { type: f.failureType, healed: 0, open: 0 };
    row[f.resolved ? "healed" : "open"] += f._count;
    byType.set(f.failureType, row);
  }
  const breakdown = [...byType.values()].sort(
    (a, b) => b.healed + b.open - (a.healed + a.open)
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Agent dashboard</h1>
        <p className="page-description">
          Break a step on purpose, then watch the system find the failure and repair it.
        </p>
      </div>

      <div className="page-content stack">
        {metrics.totalRuns === 0 && (
          <ol className="guide" aria-label="Getting started">
            {GUIDE.map(([title, text]) => (
              <li key={title}><strong>{title}</strong><span>{text}</span></li>
            ))}
          </ol>
        )}
        <div id="pipeline"><Pipeline live /></div>
        <div id="results"><Overview live={{ metrics, runs, breakdown }} /></div>

        <section id="tools">
          <div className="section-head">
            <h2>Use one tool on its own</h2>
            <Link href="/platform/history">View history</Link>
          </div>
          <div className="tool-list">
            {TOOLS.map(({ key, title, text, icon: Icon }) => (
              <Link key={key} href={`/platform/${key}`}>
                <Icon size={18} />
                <strong>{title}</strong>
                <span>{text}</span>
                <small>
                  Used {toolCounts.find((t) => t.tool === key)?._count ?? 0} times
                </small>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
