"use client";

import { useEffect, useState } from "react";
import { PRICING_TIERS } from "@/lib/pricing";

export function PricingTable({ email }: { email: string }) {
  const [loadingTierId, setLoadingTierId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [entitled, setEntitled] = useState(false);
  const [entitlementSource, setEntitlementSource] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const response = await fetch(`/api/billing/subscription-status?email=${encodeURIComponent(email)}`);
        const data = (await response.json()) as { entitled?: boolean; source?: string };
        if (!mounted) {
          return;
        }

        setEntitled(Boolean(data.entitled));
        setEntitlementSource(data.source ?? null);
      } catch {
        // Ignore status check failures and continue with normal pricing behavior.
      }
    })();

    return () => {
      mounted = false;
    };
  }, [email]);

  async function startCheckout(planId: string): Promise<void> {
    if (planId === "free") {
      window.location.href = "/app";
      return;
    }

    if (entitled) {
      window.location.href = "/app";
      return;
    }

    setLoadingTierId(planId);
    setError(null);

    try {
      const response = await fetch("/api/billing/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, email })
      });

      const data = (await response.json()) as { checkoutUrl?: string; error?: string };
      if (!response.ok || !data.checkoutUrl) {
        throw new Error(data.error ?? "Unable to start checkout session.");
      }

      window.location.href = data.checkoutUrl;
    } catch (checkoutError) {
      const message = checkoutError instanceof Error ? checkoutError.message : "Checkout failed.";
      setError(message);
    } finally {
      setLoadingTierId(null);
    }
  }

  return (
    <section className="pricingGrid" aria-label="Subscription plans">
      {PRICING_TIERS.map((tier) => (
        <article key={tier.id} className="pricingCard">
          <h3>{tier.name}</h3>
          <p className="priceTag">{tier.price}</p>
          <p>{tier.description}</p>
          <ul>
            {tier.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          <button
            type="button"
            className="primaryButton"
            onClick={() => startCheckout(tier.id)}
            disabled={loadingTierId === tier.id}
          >
            {loadingTierId === tier.id
              ? "Starting..."
              : entitled && tier.id !== "free"
                ? "Open Workspace"
                : tier.cta}
          </button>
        </article>
      ))}
      {entitled && entitlementSource === "admin_override" ? (
        <p>Dev premium override active for {email}. Paid checkout is bypassed for testing.</p>
      ) : null}
      {error ? <p className="errorText">{error}</p> : null}
    </section>
  );
}
