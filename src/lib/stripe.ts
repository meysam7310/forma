import "server-only";

import Stripe from "stripe";

let stripeClient: Stripe | null = null;

/**
 * Lazily create the Stripe client so the app can build without exposing
 * or evaluating the secret key in browser code.
 */
export function getStripe(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }

  if (!stripeClient) {
    stripeClient = new Stripe(secretKey);
  }

  return stripeClient;
}
