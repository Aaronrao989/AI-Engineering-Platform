import Link from "next/link";
import { auth } from "@/lib/auth";
import { Brand, PAPER_TITLE } from "@/components/layout/Brand";
import { AgentNetwork } from "@/components/showcase/AgentNetwork";
import { FailureStory } from "@/components/showcase/FailureStory";
import { Pipeline } from "@/components/showcase/Pipeline";
import { AgentTrio, RepairMap } from "@/components/showcase/Visuals";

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
            <a href="#repairs">Repairs</a>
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

        <section id="agents" className="visual">
          <h2>Three agents do the work</h2>
          <AgentTrio />
        </section>

        <section id="repairs" className="visual">
          <h2>Each failure gets the repair that suits it</h2>
          <RepairMap />
        </section>
      </main>

      <footer className="landing">
        <Brand />
        <Link href={href}>{cta}</Link>
      </footer>
    </div>
  );
}
