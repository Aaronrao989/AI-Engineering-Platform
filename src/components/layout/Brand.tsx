/** Project name, paper title and logo: three agents, one of them being watched. */

export const PAPER_TITLE =
  "Enhancing the Reliability of Multi-Agent AI Systems using LLMOps-Based Observability, Evaluation, and Autonomous Self-Healing";

export function Brand() {
  return (
    <span className="brand">
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden>
        <path d="M15 10L7 23H23Z" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
        <circle cx="7" cy="23" r="3" fill="currentColor" />
        <circle cx="23" cy="23" r="3" fill="currentColor" />
        <circle cx="15" cy="10" r="3" fill="currentColor" />
        <circle className="brand-ring" cx="15" cy="10" r="7.5" fill="none" strokeWidth="2" strokeDasharray="31 16" />
      </svg>
      SentinelAI
    </span>
  );
}
