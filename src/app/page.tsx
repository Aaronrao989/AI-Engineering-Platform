import Link from "next/link";
import { auth } from "@/lib/auth";
import { Brand, PAPER_TITLE } from "@/components/layout/Brand";
import { AgentNetwork } from "@/components/showcase/AgentNetwork";
import { FailureStory } from "@/components/showcase/FailureStory";
import { Pipeline } from "@/components/showcase/Pipeline";
import { SCENARIOS } from "@/components/showcase/scenarios";

const AGENTS = [
  ["Planner", "Splits the task into one to three clear steps."],
  ["Worker", "Does each step: generates, analyzes, debugs or documents code."],
  ["Reviewer", "Checks the work against the task and passes or rejects it."],
];

const STACK = [
  ["Next.js, React, TypeScript", "Pages and API in one project, with typed data passed between agents."],
  ["Groq", "Fast AI responses. One run makes four or more AI calls, so speed matters."],
  ["PostgreSQL with Prisma", "Saves every step of every run, so failures can be studied later."],
  ["NextAuth and Vercel", "Private accounts, and hosting that updates from GitHub."],
];

const QUESTIONS = [
  [
    "How does the system know something failed?",
    "Every step is saved. Fixed rules then look for errors, missing fields, repeated steps, steps over 30 seconds, scores below 5 out of 10 and reviewer rejections.",
  ],
  [
    "What if the repair also fails?",
    "Each failure gets at most three tries and about 60 seconds. After that the system stops and marks it for a person, so it cannot run forever.",
  ],
  [
    "Are the failures real?",
    "In the demo they are injected on purpose, so detection can be checked against a known fault. Real failures go through the same path.",
  ],
  [
    "What are the limits?",
    "The same AI model writes and judges the work, later steps are not run again after a repair, and generated code is not executed.",
  ],
];

export default async function LandingPage() {
  const session = await auth();
  const [href, cta] = session?.user
    ? ["/platform/dashboard", "Open dashboard"]
    : ["/register", "Create an account"];

  return (
    <div>
      <div className="hero">
        <AgentNetwork />
        <header className="landing-nav">
          <Link href="/"><Brand /></Link>
          <nav>
            <a href="#workflow">Workflow</a>
            <a href="#agents">Agents</a>
            <a href="#questions">Questions</a>
            {!session?.user && <Link href="/login">Sign in</Link>}
          </nav>
        </header>
        <div className="hero-text">
          <h1>SentinelAI</h1>
          <p className="hero-paper">{PAPER_TITLE}</p>
          <p>When an AI agent breaks, SentinelAI finds the cause and repairs it, within strict limits.</p>
          <div className="hero-actions">
            <Link href={href} className="btn btn-lg hero-cta">{cta}</Link>
            <a href="#workflow" className="btn btn-lg hero-alt">See the workflow</a>
          </div>
        </div>
      </div>

      <main className="landing">
        <section id="workflow"><Pipeline /></section>

        <section className="follow">
          <h2>Follow one failure</h2>
          <FailureStory />
        </section>

        <section id="agents" className="split">
          <div>
            <h2>Three agents do the work</h2>
            <p>Each has one job, and passes its result to the next.</p>
          </div>
          <dl className="rows">
            {AGENTS.map(([name, text]) => (
              <div key={name}><dt>{name}</dt><dd>{text}</dd></div>
            ))}
          </dl>
        </section>

        <section className="split">
          <div>
            <h2>Each failure gets the repair that suits it</h2>
            <p>Retrying blindly wastes time. The cause decides what happens next.</p>
          </div>
          <dl className="rows">
            {SCENARIOS.slice(1).map((s) => (
              <div key={s.key}><dt>{s.breaks}</dt><dd>{s.fix}</dd></div>
            ))}
          </dl>
        </section>

        <section className="split">
          <div>
            <h2>What it is built with</h2>
            <p>And why each part was chosen.</p>
          </div>
          <dl className="rows">
            {STACK.map(([name, text]) => (
              <div key={name}><dt>{name}</dt><dd>{text}</dd></div>
            ))}
          </dl>
        </section>

        <section id="questions" className="split">
          <h2>Questions people ask</h2>
          <div className="faq">
            {QUESTIONS.map(([q, a]) => (
              <details key={q}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </section>
      </main>

      <footer className="landing">
        <Brand />
        <Link href={href}>{cta}</Link>
      </footer>
    </div>
  );
}
