import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook signature configuration is missing." },
      { status: 400 }
    );
  }

  // Stripe requires the unmodified raw request body for signature verification.
  const rawBody = await request.text();

  let event: Stripe.Event;

  try {
    event = getStripe().webhooks.constructEvent(
      rawBody,
      signature,
      webhookSecret
    );
  } catch (error) {
    console.error("FORMA Stripe webhook signature verification failed:", error);

    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 400 }
    );
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object as Stripe.Checkout.Session;

      if (session.payment_status === "paid") {
        // Stripe has confirmed payment. This is the correct server-side
        // event to trigger order persistence, confirmation emails and fulfilment.
        // A database/order-management service can be connected here next.
        console.info("FORMA payment confirmed:", {
          sessionId: session.id,
          amountTotal: session.amount_total,
          currency: session.currency,
          customerEmail: session.customer_details?.email,
        });
      }

      break;
    }

    case "checkout.session.async_payment_failed": {
      const session = event.data.object as Stripe.Checkout.Session;

      console.warn("FORMA delayed payment failed:", {
        sessionId: session.id,
      });

      break;
    }

    default:
      // Acknowledge event types that this endpoint does not need to process.
      break;
  }

  return NextResponse.json({ received: true });
}
