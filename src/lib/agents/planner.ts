/**
 * Planner agent — turns a task string into an ordered plan of tool steps.
 * Uses AIService.completeJson so the call flows through the shared LLM layer.
 */

import { AIService } from "@/lib/ai/service";
import { verifyPlannerOutput } from "@/lib/reliability/verifier";
import { AGENT_PROMPTS } from "./prompts";
import type { AgentStepResult, PlannerOutput } from "./types";

export async function runPlanner(
  task: string
): Promise<AgentStepResult<PlannerOutput>> {
  const input = { task };
  const plan = (repairHint?: string) =>
    AIService.completeJson<PlannerOutput>(
      AGENT_PROMPTS.planner,
      `Task:\n${task}`,
      { repairHint }
    );

  let { result, model, durationMs, tokens } = await plan();

  // Nothing downstream can run without a plan, so repair a malformed one once.
  const check = verifyPlannerOutput(result);
  if (!check.valid) {
    const retry = await plan(
      `Your previous plan was invalid: ${check.errors.join("; ")}. Respond with ONLY the JSON object in the exact structure requested.`
    );
    result = retry.result;
    model = retry.model;
    durationMs += retry.durationMs;
    tokens += retry.tokens;
  }
  if (!Array.isArray(result?.steps) || result.steps.length === 0) {
    throw new Error("Planner returned no usable steps.");
  }

  return {
    component: "planner",
    input,
    output: result,
    model,
    latencyMs: durationMs,
    tokens,
    status: "success",
  };
}
