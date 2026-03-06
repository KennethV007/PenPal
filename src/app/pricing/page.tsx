import { PricingTable } from "@/components/pricing-table";

const demoEmail = process.env.NEXT_PUBLIC_DEMO_EMAIL ?? "dev@penpal.ai";

export default function PricingPage() {
  return (
    <main className="marketingPage">
      <section className="hero compact">
        <p className="eyebrow">Pricing</p>
        <h1>Choose the plan that matches your writing cadence.</h1>
        <p>Checkout is enabled. Non-production environments use Stripe test mode keys.</p>
      </section>
      <PricingTable email={demoEmail} />
    </main>
  );
}
