"use client";

/**
 * Assistant side panel, available on every platform page. Uses the existing
 * /api/ai/assistant endpoint and sends a short project brief with each question.
 * Chats here are not saved; the full AI Assistant page keeps history.
 */

import { useEffect, useRef, useState } from "react";
import { MessageSquare, Send, X } from "lucide-react";
import { PAPER_TITLE } from "./Brand";
import type { ChatMessage } from "@/types/ai";
import { escapeHtml, formatMarkdown } from "@/lib/utils/markdown";

const BRIEF = `You are answering questions about this project, SentinelAI. Facts:
- Research paper: "${PAPER_TITLE}".
- It is a web platform where AI agents do coding tasks, with a reliability layer that detects failures and repairs them.
- Order: Planner, Worker, Reviewer (the 3 agents), Evaluator, Detector, Diagnoser, Recovery. A rule-based Verifier checks the structure of the Planner, Worker and Reviewer outputs.
- The Planner makes 1-3 steps. The Worker generates, analyzes, debugs or documents code. The Reviewer says pass, fail or needs improvement. The Evaluator is an AI judge scoring relevance, completeness and correctness out of 10.
- The Detector uses rules: exceptions, invalid output, steps over 30s, loops, score below 5, reviewer rejection.
- Repairs: retry with backoff (crash, timeout, rate limit), prompt repair (bad format, low quality), model fallback (model unavailable), escalate (loop: stop, never retry). Limits: 3 tries and about 60s per failure, 5 failures per run.
- Faults can be injected on purpose for testing.
- Metrics: task success before and after repair, detection rate, recovery success rate, mean time to recovery.
- Stack: Next.js, React, TypeScript, Groq (openai/gpt-oss-120b, fallback gpt-oss-20b), PostgreSQL on Supabase, Prisma, NextAuth, Vercel.
- Limits: faults are simulated; the same model writes and judges; later steps are not re-run after a repair; generated code is not executed.
Answer in plain words, under 120 words, without tables. If the facts do not cover a question about the project, say so. Never invent results or accuracy numbers.`;

const SUGGESTIONS = [
  "Explain the workflow in simple words",
  "How does it know something failed?",
  "Why is a loop stopped and not repaired?",
  "What are the limitations?",
];

export function AssistantPanel() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages, loading]);

  async function ask(text: string) {
    if (!text.trim() || loading) return;
    const next: ChatMessage[] = [...messages, { role: "user", content: text.trim() }];
    setMessages(next);
    setInput("");
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            { role: "user", content: BRIEF },
            { role: "assistant", content: "Understood." },
            ...next.slice(-10),
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);
      setMessages([...next, { role: "assistant", content: data.content }]);
    } catch (e) {
      setError((e instanceof Error && e.message) || "No answer came back. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button className="btn btn-primary assistant-open" onClick={() => setOpen(true)}>
        <MessageSquare size={16} /> Ask the assistant
      </button>
    );
  }

  return (
    <aside className="assistant-panel" aria-label="Project assistant">
      <header>
        <div>
          <strong>Project assistant</strong>
          <div className="text-xs text-secondary">Ask how the platform works</div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)} aria-label="Close assistant">
          <X size={16} />
        </button>
      </header>

      <div className="assistant-messages" aria-live="polite">
        {messages.length === 0 &&
          SUGGESTIONS.map((s) => (
            <button key={s} className="suggestion" onClick={() => ask(s)}>{s}</button>
          ))}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`chat-bubble chat-bubble-${m.role}`}
            dangerouslySetInnerHTML={{
              __html: m.role === "assistant" ? formatMarkdown(m.content) : escapeHtml(m.content),
            }}
          />
        ))}
        {loading && <div className="text-sm text-secondary">Thinking</div>}
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <div ref={endRef} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); ask(input); }}>
        <input
          className="input"
          placeholder="Ask a question"
          aria-label="Your question"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoFocus
        />
        <button className="btn btn-primary" disabled={loading || !input.trim()} aria-label="Send">
          <Send size={16} />
        </button>
      </form>
    </aside>
  );
}
