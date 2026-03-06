import Link from "next/link";
import { PricingTable } from "@/components/pricing-table";

const demoEmail = process.env.NEXT_PUBLIC_DEMO_EMAIL ?? "dev@penpal.ai";

export default function HomePage() {
  return (
    <main className="marketingPage">
      <section className="hero">
        <p className="eyebrow">AI Writing IDE</p>
        <h1>Write like it is still your voice, only faster.</h1>
        <p>
          PenPal combines a full writing workspace with an AI sidecar that can answer questions, propose edits, and wait for
          your approval before changing a single word.
        </p>
        <div className="actionRow">
          <Link href="/app" className="primaryButton">
            Open Workspace
          </Link>
          <Link href="/waitlist" className="secondaryButton">
            Join Waitlist
          </Link>
        </div>
      </section>

      <section className="featureGrid">
        <article>
          <h2>Selection-Aware Chat</h2>
          <p>Highlight text and ask contextual questions with nearby paragraph awareness.</p>
        </article>
        <article>
          <h2>Approval-Gated Edits</h2>
          <p>AI proposes changes with red/green diff preview before anything is applied.</p>
        </article>
        <article>
          <h2>Tab Complete</h2>
          <p>Hit tab in the editor to accelerate drafting with low-latency completions.</p>
        </article>
      </section>

      <section>
        <h2>Plans</h2>
        <PricingTable email={demoEmail} />
      </section>
    </main>
  );
}
