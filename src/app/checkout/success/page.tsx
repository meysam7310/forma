import Link from "next/link";
import { ArrowRight, Check, LockKeyhole } from "lucide-react";
import ClearCartAfterPayment from "./clear-cart";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CheckoutSuccessPageProps = {
  searchParams: Promise<{
    session_id?: string;
  }>;
};

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

export default async function CheckoutSuccessPage({
  searchParams,
}: CheckoutSuccessPageProps) {
  const { session_id: sessionId } = await searchParams;

  if (!sessionId) {
    return (
      <main className="checkout-page">
        <header className="checkout-header">
          <Link href="/" className="checkout-brand">FORMA</Link>
          <span className="checkout-demo-label">ORDER STATUS</span>
        </header>
        <section className="checkout-empty">
          <h1>We couldn’t verify this payment.</h1>
          <p>There is no payment reference in this checkout link.</p>
          <Link href="/checkout" className="checkout-primary-button">
            RETURN TO CHECKOUT <ArrowRight size={17} />
          </Link>
        </section>
      </main>
    );
  }

  try {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== "paid") {
      return (
        <main className="checkout-page">
          <header className="checkout-header">
            <Link href="/" className="checkout-brand">FORMA</Link>
            <span className="checkout-demo-label">ORDER STATUS</span>
          </header>
          <section className="checkout-empty">
            <h1>Payment is not confirmed yet.</h1>
            <p>
              Stripe has not confirmed a completed payment for this session.
              Your shopping bag has not been cleared.
            </p>
            <Link href="/checkout" className="checkout-primary-button">
              RETURN TO CHECKOUT <ArrowRight size={17} />
            </Link>
          </section>
        </main>
      );
    }

    const lineItems = await stripe.checkout.sessions.listLineItems(session.id, {
      limit: 100,
    });

    const quantity = lineItems.data.reduce(
      (total, item) => total + (item.quantity ?? 0),
      0
    );

    const currency = (session.currency || "eur").toUpperCase();
    const total = session.amount_total ?? 0;

    return (
      <main className="checkout-page">
        <header className="checkout-header">
          <Link href="/" className="checkout-brand">FORMA</Link>
          <span className="checkout-demo-label">ORDER CONFIRMED</span>
        </header>

        <ClearCartAfterPayment />

        <section className="payment-success">
          <div className="success-icon">
            <Check size={32} strokeWidth={1.8} />
          </div>

          <span className="checkout-kicker">PAYMENT CONFIRMED</span>
          <h1>Thank you for your order.</h1>
          <p className="success-description">
            Your payment has been confirmed by Stripe. Your order details are
            shown below.
          </p>

          <div className="success-summary">
            <div>
              <span>Payment reference</span>
              <strong>{session.id}</strong>
            </div>
            <div>
              <span>Items</span>
              <strong>{quantity}</strong>
            </div>
            <div>
              <span>Payment amount</span>
              <strong>{formatMoney(total, currency)}</strong>
            </div>
            <div>
              <span>Payment status</span>
              <strong className="success-status">Paid</strong>
            </div>
            <div>
              <span>Confirmation email</span>
              <strong>{session.customer_details?.email || "Not provided"}</strong>
            </div>
          </div>

          <p className="demo-disclaimer">
            Keep your payment reference for future correspondence about this
            order.
          </p>

          <Link href="/" className="checkout-primary-button">
            RETURN TO FORMA
            <ArrowRight size={17} />
          </Link>

          <div className="gateway-footnote">
            <LockKeyhole size={13} />
            <span>Payment processed securely by Stripe</span>
          </div>
        </section>

        <footer className="checkout-footer">
          <span>FORMA</span>
          <span>ORDER CONFIRMED · THANK YOU</span>
        </footer>
      </main>
    );
  } catch (error) {
    console.error("FORMA payment verification error:", error);

    return (
      <main className="checkout-page">
        <header className="checkout-header">
          <Link href="/" className="checkout-brand">FORMA</Link>
          <span className="checkout-demo-label">ORDER STATUS</span>
        </header>
        <section className="checkout-empty">
          <h1>We couldn’t verify your payment.</h1>
          <p>
            Please check your Stripe receipt before trying again. Your bag has
            not been cleared automatically.
          </p>
          <Link href="/checkout" className="checkout-primary-button">
            RETURN TO CHECKOUT <ArrowRight size={17} />
          </Link>
        </section>
      </main>
    );
  }
}
