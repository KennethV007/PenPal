"use client";

import { FormEvent, useState } from "react";

export default function WaitlistPage() {
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState("pro");
  const [status, setStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSubmitting(true);
    setStatus(null);

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, intentPlan: plan })
      });

      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Unable to join waitlist.");
      }

      setStatus(data.message ?? "You are on the waitlist.");
      setEmail("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to submit form.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="marketingPage">
      <section className="hero compact">
        <p className="eyebrow">Waitlist</p>
        <h1>Stay in the loop for major PenPal updates.</h1>
      </section>

      <form className="waitlistForm" onSubmit={submit}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
        />

        <label htmlFor="plan">Interested plan</label>
        <select id="plan" value={plan} onChange={(event) => setPlan(event.target.value)}>
          <option value="free">Free</option>
          <option value="pro">Pro</option>
          <option value="studio">Studio</option>
        </select>

        <button type="submit" className="primaryButton" disabled={submitting}>
          {submitting ? "Submitting..." : "Join Waitlist"}
        </button>

        {status ? <p>{status}</p> : null}
      </form>
    </main>
  );
}
