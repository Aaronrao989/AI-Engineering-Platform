/**
 * Sample data for the showcase UI. Everything here is illustrative and is always
 * labelled "Sample" on screen. Live numbers come from the database instead.
 *
 * Sample results use the same shape as POST /api/reliability/run, so the
 * pipeline view renders sample and live runs through the same code.
 */

import type { RecentRun, ReliabilityMetrics } from "@/lib/reliability/metrics";

export interface RunResult {
  runId?: string;
  totalLatencyMs: number;
  injectedFaults: number;
  evaluation: { overall: number } | null;
  outputs: {
    tool: string;
    result: { code?: string; language?: string; fix?: { correctedCode?: string } };
  }[];
  failures: { component: string; failureType: string; category: string }[];
  recoveries: {
    failureType: string;
    strategy: string;
    recovered: boolean;
    escalated: boolean;
    attempts: number;
  }[];
}

export interface FailureBreakdown {
  type: string;
  healed: number;
  open: number;
}

export const SAMPLE_TASK = "Write a function that reverses a string.";

const CODE = `def reverse_string(text: str) -> str:
    """Return the characters of text in reverse order."""
    return text[::-1]`;

function sample(
  overall: number,
  failures: RunResult["failures"] = [],
  strategy = "retry",
  healed = true
): RunResult {
  // As in real runs, a broken answer is also rejected by the Reviewer and scored low.
  const broken = overall < 5;
  const all = broken
    ? [
        ...failures,
        { component: "evaluator", failureType: "low_quality", category: "quality_degradation" },
        { component: "reviewer", failureType: "review_rejected", category: "quality_rejection" },
      ]
    : failures;
  return {
    totalLatencyMs: 6700,
    injectedFaults: failures.length ? 1 : 0,
    evaluation: { overall },
    outputs: [{ tool: "generate", result: { code: CODE, language: "python" } }],
    failures: all,
    recoveries: all.map((f, i) => ({
      failureType: f.failureType,
      strategy: i === 0 ? strategy : "prompt_repair",
      recovered: healed,
      escalated: !healed,
      attempts: healed ? 1 : 0,
    })),
  };
}

const worker = (failureType: string, category: string) => [
  { component: "worker:generate", failureType, category },
];

export const SCENARIOS = [
  {
    key: "none",
    label: "Healthy run",
    breaks: "Nothing",
    fix: "None needed",
    result: sample(9.7),
  },
  {
    key: "model_unavailable",
    label: "Model unavailable",
    breaks: "The AI model cannot be reached",
    fix: "Switch to a fallback model",
    result: sample(0.3, worker("exception", "model_unavailable"), "model_fallback"),
  },
  {
    key: "invalid_output",
    label: "Invalid output",
    breaks: "The answer is missing a required field",
    fix: "Ask again with a stricter prompt",
    result: sample(
      2.7,
      [
        {
          component: "verifier:worker:generate",
          failureType: "invalid_output",
          category: "schema_violation",
        },
      ],
      "prompt_repair"
    ),
  },
  {
    key: "invalid_json",
    label: "Invalid JSON",
    breaks: "The answer is not readable JSON",
    fix: "Ask again with a stricter prompt",
    result: sample(0.3, worker("exception", "malformed_output"), "prompt_repair"),
  },
  {
    key: "tool_error",
    label: "Tool crash",
    breaks: "A tool crashes while running",
    fix: "Retry, waiting longer each time",
    result: sample(0.3, worker("exception", "runtime_or_model_error")),
  },
  {
    key: "timeout",
    label: "Timeout",
    breaks: "The AI takes too long to answer",
    fix: "Retry, waiting longer each time",
    result: sample(0.3, worker("exception", "timeout")),
  },
  {
    key: "loop",
    label: "Loop",
    breaks: "The same step keeps repeating",
    fix: "Stop and escalate to a person",
    result: sample(9, worker("loop", "control_flow"), "escalate", false),
  },
];

/** [task, injected, detected, resolved, latencyMs, tokens] */
const ROWS: [string, number, number, number, number, number][] = [
  ["Reverse a string", 0, 0, 0, 6691, 3817],
  ["Reverse a string", 1, 3, 3, 5946, 2753],
  ["Check if a number is prime", 1, 1, 1, 7120, 3904],
  ["Return the nth Fibonacci number", 1, 2, 2, 6480, 3102],
  ["Validate an email address", 1, 1, 1, 6875, 3350],
  ["Sort a list of dictionaries", 1, 2, 2, 7304, 3688],
  ["Reverse a string", 1, 1, 0, 9830, 5210],
  ["Merge two sorted lists", 0, 0, 0, 6922, 3771],
];

export const SAMPLE_RUNS: RecentRun[] = ROWS.map(
  ([task, injectedFaults, detected, resolved, totalLatencyMs, totalTokens], i) => ({
    id: `sample-${i}`,
    task,
    status: "success",
    injectedFaults,
    detected,
    resolved,
    recoveries: detected,
    totalLatencyMs,
    totalTokens,
    createdAt: "",
  })
);

/** Derived from ROWS above: 8 runs, 6 with faults, 10 failures, 9 healed. */
export const SAMPLE_METRICS: ReliabilityMetrics = {
  totalRuns: 8,
  runsWithInjectedFaults: 6,
  taskSuccessRateBefore: 2 / 8,
  taskSuccessRateAfter: 7 / 8,
  reliabilityGain: 5 / 8,
  failureDetectionRate: 1,
  totalFailuresDetected: 10,
  failuresResolved: 9,
  recoveryAttempts: 10,
  recoveriesSucceeded: 9,
  escalations: 1,
  recoverySuccessRate: 0.9,
  mttrMs: 1840,
};

export const SAMPLE_BREAKDOWN: FailureBreakdown[] = [
  { type: "exception", healed: 4, open: 0 },
  { type: "low_quality", healed: 2, open: 0 },
  { type: "review_rejected", healed: 2, open: 0 },
  { type: "invalid_output", healed: 1, open: 0 },
  { type: "loop", healed: 0, open: 1 },
];
